from flask import Flask, send_from_directory, jsonify
from flask_login import LoginManager

from config import Config
from extensions import mail
from models import db, Admin
from routes import api


def create_app():
    app = Flask(__name__, static_folder='sky', static_url_path='')
    app.config.from_object(Config)

    db.init_app(app)
    mail.init_app(app)

    login_manager = LoginManager()
    login_manager.init_app(app)

    @login_manager.user_loader
    def load_user(user_id):
        return Admin.query.get(int(user_id))

    @login_manager.unauthorized_handler
    def unauthorized():
        return jsonify({'error': 'Authentication required'}), 401

    app.register_blueprint(api)

    @app.route('/')
    def index():
        return send_from_directory('sky', 'admin.html')

    @app.route('/reset-password/<token>')
    def reset_password_ui(token):
        return send_from_directory('sky', 'admin.html')

    with app.app_context():
        db.create_all()

    return app


if __name__ == '__main__':
    application = create_app()
    application.run(debug=True)
