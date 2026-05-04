import json
import re
import secrets
from datetime import datetime, timedelta

from flask import Blueprint, request, jsonify, current_app
from flask_login import login_user, logout_user, login_required, current_user
from werkzeug.security import generate_password_hash, check_password_hash

from models import db, Admin, Opportunity
from mailer import send_password_reset, send_student_invitation

api = Blueprint('api', __name__)

ALLOWED_CATEGORIES = {'technology', 'business', 'design', 'marketing', 'data', 'other'}
EMAIL_RE = re.compile(r'^[^\s@]+@[^\s@]+\.[^\s@]+$')

# In-memory token store: {token: {'email': str, 'expires': datetime}}
_reset_tokens: dict = {}


# --------------------------------------------------------------------------- #
# Auth
# --------------------------------------------------------------------------- #

@api.route('/api/signup', methods=['POST'])
def signup():
    data = request.get_json(silent=True) or {}
    name    = (data.get('name') or '').strip()
    email   = (data.get('email') or '').strip().lower()
    password = data.get('password') or ''
    confirm  = data.get('confirmPassword') or ''

    if not name or not email or not password or not confirm:
        return jsonify({'error': 'All fields are required'}), 400
    if not EMAIL_RE.match(email):
        return jsonify({'error': 'Please enter a valid email address'}), 400
    if len(password) < 8:
        return jsonify({'error': 'Password must be at least 8 characters'}), 400
    if password != confirm:
        return jsonify({'error': 'Passwords do not match'}), 400
    if Admin.query.filter_by(email=email).first():
        return jsonify({'error': 'An account with this email already exists'}), 409

    admin = Admin(
        full_name=name,
        email=email,
        password_hash=generate_password_hash(password),
    )
    db.session.add(admin)
    db.session.commit()
    return jsonify({'message': 'Account created successfully'}), 201


@api.route('/api/login', methods=['POST'])
def login():
    data = request.get_json(silent=True) or {}
    email    = (data.get('email') or '').strip().lower()
    password = data.get('password') or ''
    remember = bool(data.get('rememberMe', False))

    admin = Admin.query.filter_by(email=email).first()
    if not admin or not check_password_hash(admin.password_hash, password):
        return jsonify({'error': 'Invalid email or password'}), 401

    login_user(admin, remember=remember)
    return jsonify({'message': 'Login successful', 'email': admin.email, 'name': admin.full_name}), 200


@api.route('/api/logout', methods=['POST'])
@login_required
def logout():
    logout_user()
    return jsonify({'message': 'Signed out successfully'}), 200


@api.route('/api/me', methods=['GET'])
def me():
    if current_user.is_authenticated:
        return jsonify({'email': current_user.email, 'name': current_user.full_name}), 200
    return jsonify({'error': 'Not authenticated'}), 401


@api.route('/api/forgot-password', methods=['POST'])
def forgot_password():
    data  = request.get_json(silent=True) or {}
    email = (data.get('email') or '').strip().lower()

    admin = Admin.query.filter_by(email=email).first()
    reset_link = None
    if admin:
        token = secrets.token_urlsafe(32)
        _reset_tokens[token] = {
            'email': email,
            'expires': datetime.utcnow() + timedelta(hours=1),
        }
        host = request.host_url.rstrip('/')
        reset_link = f"{host}/reset-password/{token}"
        sent = send_password_reset(email, reset_link)
        if not sent:
            # Email not configured — return the link so the UI can display it
            return jsonify({
                'message': 'Reset link generated (email not configured)',
                'resetLink': reset_link,
            }), 200

    return jsonify({'message': 'If that email is registered, a reset link has been sent'}), 200


@api.route('/api/reset-password/validate/<token>', methods=['GET'])
def reset_password_validate(token):
    entry = _reset_tokens.get(token)
    if not entry:
        return jsonify({'error': 'Invalid or expired reset link'}), 400
    if datetime.utcnow() > entry['expires']:
        del _reset_tokens[token]
        return jsonify({'error': 'This reset link has expired. Please request a new one.'}), 400
    return jsonify({'message': 'Token is valid', 'email': entry['email']}), 200


@api.route('/api/reset-password', methods=['POST'])
def do_reset_password():
    data     = request.get_json(silent=True) or {}
    token    = (data.get('token') or '').strip()
    password = data.get('newPassword') or ''
    confirm  = data.get('confirmPassword') or ''

    entry = _reset_tokens.get(token)
    if not entry:
        return jsonify({'error': 'Invalid or expired reset link'}), 400
    if datetime.utcnow() > entry['expires']:
        del _reset_tokens[token]
        return jsonify({'error': 'This reset link has expired. Please request a new one.'}), 400

    if len(password) < 8:
        return jsonify({'error': 'Password must be at least 8 characters'}), 400
    if password != confirm:
        return jsonify({'error': 'Passwords do not match'}), 400

    admin = Admin.query.filter_by(email=entry['email']).first()
    if not admin:
        return jsonify({'error': 'Account not found'}), 404

    admin.password_hash = generate_password_hash(password)
    db.session.commit()
    del _reset_tokens[token]
    return jsonify({'message': 'Password updated successfully'}), 200


# --------------------------------------------------------------------------- #
# Students
# --------------------------------------------------------------------------- #

@api.route('/api/students/invite', methods=['POST'])
@login_required
def invite_student():
    data       = request.get_json(silent=True) or {}
    first_name = (data.get('firstName') or '').strip()
    last_name  = (data.get('lastName') or '').strip()
    email      = (data.get('email') or '').strip().lower()

    if not first_name or not last_name or not email:
        return jsonify({'error': 'First name, last name, and email are required'}), 400
    if not EMAIL_RE.match(email):
        return jsonify({'error': 'Please enter a valid email address'}), 400

    sent = send_student_invitation(first_name, last_name, email, current_user.full_name)
    if sent:
        return jsonify({'message': f'Invitation sent to {email}'}), 200
    else:
        return jsonify({
            'message': f'Student added. (Email not configured — see server console for details.)'
        }), 200


# --------------------------------------------------------------------------- #
# Opportunities
# --------------------------------------------------------------------------- #

def _validate_opportunity(data):
    """Returns (payload_dict, error_str). error_str is None on success."""
    name        = (data.get('name') or '').strip()
    duration    = (data.get('duration') or '').strip()
    start_date  = (data.get('startDate') or '').strip()
    description = (data.get('description') or '').strip()
    skills_raw  = data.get('skills') or []
    category    = (data.get('category') or '').strip().lower()
    future_opps = (data.get('futureOpportunities') or '').strip()
    max_app     = data.get('maxApplicants')
    prerequisites = (data.get('prerequisites') or '').strip()

    if not all([name, duration, start_date, description, category, future_opps]):
        return None, 'All required fields must be filled'
    if not skills_raw:
        return None, 'Skills are required'
    if category not in ALLOWED_CATEGORIES:
        return None, f'Invalid category "{category}"'

    if isinstance(skills_raw, str):
        skills_list = [s.strip() for s in skills_raw.split(',') if s.strip()]
    else:
        skills_list = [str(s).strip() for s in skills_raw if str(s).strip()]
    if not skills_list:
        return None, 'At least one skill is required'

    if max_app is not None:
        try:
            max_app = int(max_app)
            if max_app <= 0:
                max_app = None
        except (ValueError, TypeError):
            max_app = None

    return {
        'name': name,
        'duration': duration,
        'start_date': start_date,
        'description': description,
        'skills': json.dumps(skills_list),
        'category': category,
        'future_opportunities': future_opps,
        'max_applicants': max_app,
        'prerequisites': prerequisites,
    }, None


@api.route('/api/opportunities/count', methods=['GET'])
@login_required
def opportunity_count():
    count = Opportunity.query.filter_by(admin_id=current_user.id).count()
    return jsonify({'count': count}), 200


@api.route('/api/opportunities', methods=['GET'])
@login_required
def get_opportunities():
    opps = Opportunity.query.filter_by(admin_id=current_user.id).all()
    return jsonify({'status': 'success', 'data': [o.to_dict() for o in opps]}), 200


@api.route('/api/opportunities', methods=['POST'])
@login_required
def create_opportunity():
    payload, error = _validate_opportunity(request.get_json(silent=True) or {})
    if error:
        return jsonify({'error': error}), 400
    opp = Opportunity(**payload, admin_id=current_user.id)
    db.session.add(opp)
    db.session.commit()
    return jsonify({'status': 'success', 'data': opp.to_dict()}), 201


@api.route('/api/opportunities/<int:opp_id>', methods=['GET'])
@login_required
def get_opportunity(opp_id):
    opp = Opportunity.query.filter_by(id=opp_id, admin_id=current_user.id).first()
    if not opp:
        return jsonify({'error': 'Opportunity not found'}), 404
    return jsonify({'status': 'success', 'data': opp.to_dict()}), 200


@api.route('/api/opportunities/<int:opp_id>', methods=['PUT'])
@login_required
def update_opportunity(opp_id):
    opp = Opportunity.query.filter_by(id=opp_id, admin_id=current_user.id).first()
    if not opp:
        return jsonify({'error': 'Opportunity not found'}), 404
    payload, error = _validate_opportunity(request.get_json(silent=True) or {})
    if error:
        return jsonify({'error': error}), 400
    for key, value in payload.items():
        setattr(opp, key, value)
    db.session.commit()
    return jsonify({'status': 'success', 'data': opp.to_dict()}), 200


@api.route('/api/opportunities/<int:opp_id>', methods=['DELETE'])
@login_required
def delete_opportunity(opp_id):
    opp = Opportunity.query.filter_by(id=opp_id, admin_id=current_user.id).first()
    if not opp:
        return jsonify({'error': 'Opportunity not found'}), 404
    db.session.delete(opp)
    db.session.commit()
    return jsonify({'status': 'success', 'message': 'Opportunity deleted'}), 200
