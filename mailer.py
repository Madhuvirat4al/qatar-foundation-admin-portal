from flask import current_app
from flask_mail import Message
from extensions import mail


def _suppressed():
    return current_app.config.get('MAIL_SUPPRESS_SEND', True)


def send_password_reset(to_email, reset_link):
    if _suppressed():
        current_app.logger.warning(
            '[MAIL SUPPRESSED] Password reset link for %s: %s', to_email, reset_link
        )
        print(f'\n[PASSWORD RESET] No email credentials configured.')
        print(f'  Reset link for {to_email}:\n  {reset_link}\n')
        return False

    msg = Message(
        subject='Sky Foundation – Password Reset Request',
        recipients=[to_email],
    )
    msg.html = f"""
    <div style="font-family:sans-serif;max-width:520px;margin:auto;padding:32px;
                border:1px solid #e0e0e0;border-radius:10px;">
      <h2 style="color:#8B1A1A;margin-bottom:8px;">Sky Foundation</h2>
      <p style="color:#555;margin-bottom:24px;">Universal Skills Passport Admin Portal</p>
      <hr style="border:none;border-top:1px solid #eee;margin-bottom:24px;">
      <h3 style="color:#222;">Reset Your Password</h3>
      <p style="color:#444;line-height:1.6;">
        We received a request to reset the password for your admin account.
        Click the button below to set a new password. This link expires in <strong>1 hour</strong>.
      </p>
      <a href="{reset_link}"
         style="display:inline-block;margin:24px 0;padding:12px 28px;
                background:#8B1A1A;color:#fff;text-decoration:none;
                border-radius:6px;font-weight:600;">
        Reset Password
      </a>
      <p style="color:#888;font-size:13px;">
        If you did not request a password reset, you can safely ignore this email.
        Your password will not change.
      </p>
      <p style="color:#aaa;font-size:12px;margin-top:32px;">
        Sky Foundation · Universal Skills Passport
      </p>
    </div>
    """
    msg.body = f"Reset your password here: {reset_link}\n\nThis link expires in 1 hour."

    try:
        mail.send(msg)
        return True
    except Exception as exc:
        current_app.logger.error('Failed to send reset email to %s: %s', to_email, exc)
        print(f'\n[EMAIL ERROR] {exc}')
        print(f'  Fallback reset link for {to_email}:\n  {reset_link}\n')
        return False


def send_student_invitation(first_name, last_name, to_email, invited_by):
    if _suppressed():
        current_app.logger.warning(
            '[MAIL SUPPRESSED] Invitation for %s %s <%s>', first_name, last_name, to_email
        )
        print(f'\n[STUDENT INVITE] No email credentials configured.')
        print(f'  Would have sent invitation to: {first_name} {last_name} <{to_email}>\n')
        return False

    msg = Message(
        subject='You\'ve been invited to Sky Foundation\'s Skills Passport',
        recipients=[to_email],
    )
    msg.html = f"""
    <div style="font-family:sans-serif;max-width:520px;margin:auto;padding:32px;
                border:1px solid #e0e0e0;border-radius:10px;">
      <h2 style="color:#8B1A1A;margin-bottom:8px;">Sky Foundation</h2>
      <p style="color:#555;margin-bottom:24px;">Universal Skills Passport</p>
      <hr style="border:none;border-top:1px solid #eee;margin-bottom:24px;">
      <h3 style="color:#222;">Welcome, {first_name}!</h3>
      <p style="color:#444;line-height:1.6;">
        <strong>{invited_by}</strong> has added you to the
        <strong>Sky Foundation Universal Skills Passport</strong> platform.
        This platform helps you track your learning journey, earn certifications,
        and discover new opportunities.
      </p>
      <p style="color:#444;line-height:1.6;margin-top:16px;">
        Your account has been created. Please contact your administrator
        for your login credentials or visit the portal to get started.
      </p>
      <p style="color:#888;font-size:13px;margin-top:32px;">
        If you believe this invitation was sent in error, please ignore this email.
      </p>
      <p style="color:#aaa;font-size:12px;margin-top:16px;">
        Sky Foundation · Universal Skills Passport
      </p>
    </div>
    """
    msg.body = (
        f"Hello {first_name} {last_name},\n\n"
        f"{invited_by} has added you to the Sky Foundation Universal Skills Passport platform.\n\n"
        f"Please contact your administrator for login credentials.\n\n"
        f"Sky Foundation"
    )

    try:
        mail.send(msg)
        return True
    except Exception as exc:
        current_app.logger.error('Failed to send invite to %s: %s', to_email, exc)
        print(f'\n[EMAIL ERROR] {exc}\n')
        return False
