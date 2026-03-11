"""
Authentication Module for Sales Forecasting System
Handles user registration, login, logout, JWT tokens, and protected routes.
"""

from flask import Blueprint, request, jsonify, g
from functools import wraps
import sqlite3
import hashlib
import hmac
import secrets
import os
import json
import base64
import time
from datetime import datetime, timedelta

auth_bp = Blueprint('auth', __name__)

# ─── Config ──────────────────────────────────────────────────
SECRET_KEY = os.environ.get('SECRET_KEY', 'dev-secret-change-in-production-xyz789')
TOKEN_EXPIRY_HOURS = 24
REFRESH_EXPIRY_DAYS = 7

DB_PATH = os.path.join(os.path.dirname(__file__), 'sales_forecast.db')


# ─── Database ────────────────────────────────────────────────
def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_auth_db():
    """Create auth tables if they don't exist."""
    conn = get_db()
    c = conn.cursor()

    c.execute('''CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        salt TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'analyst',
        is_active INTEGER NOT NULL DEFAULT 1,
        last_login TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )''')

    c.execute('''CREATE TABLE IF NOT EXISTS refresh_tokens (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        token TEXT UNIQUE NOT NULL,
        expires_at TEXT NOT NULL,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )''')

    c.execute('''CREATE TABLE IF NOT EXISTS login_attempts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT NOT NULL,
        ip_address TEXT,
        success INTEGER NOT NULL DEFAULT 0,
        attempted_at TEXT DEFAULT CURRENT_TIMESTAMP
    )''')

    # Seed a default admin user
    c.execute("SELECT COUNT(*) FROM users")
    if c.fetchone()[0] == 0:
        salt = secrets.token_hex(32)
        pw_hash = _hash_password('Demo@1234', salt)
        c.execute(
            "INSERT INTO users (name, email, password_hash, salt, role) VALUES (?,?,?,?,?)",
            ('Admin User', 'admin@salesforecast.io', pw_hash, salt, 'admin')
        )

    conn.commit()
    conn.close()


# ─── Password Hashing ────────────────────────────────────────
def _hash_password(password: str, salt: str) -> str:
    dk = hashlib.pbkdf2_hmac('sha256', password.encode(), salt.encode(), 260_000)
    return dk.hex()


def _verify_password(password: str, salt: str, stored_hash: str) -> bool:
    return hmac.compare_digest(_hash_password(password, salt), stored_hash)


# ─── JWT-like Tokens (no external deps) ──────────────────────
def _b64url_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b'=').decode()


def _b64url_decode(s: str) -> bytes:
    padding = 4 - len(s) % 4
    return base64.urlsafe_b64decode(s + '=' * padding)


def _create_token(payload: dict) -> str:
    header = _b64url_encode(json.dumps({'alg': 'HS256', 'typ': 'JWT'}).encode())
    body = _b64url_encode(json.dumps(payload).encode())
    unsigned = f'{header}.{body}'
    sig = hmac.new(SECRET_KEY.encode(), unsigned.encode(), hashlib.sha256).digest()
    return f'{unsigned}.{_b64url_encode(sig)}'


def _verify_token(token: str) -> dict | None:
    try:
        parts = token.split('.')
        if len(parts) != 3:
            return None
        header, body, sig = parts
        unsigned = f'{header}.{body}'
        expected_sig = hmac.new(SECRET_KEY.encode(), unsigned.encode(), hashlib.sha256).digest()
        if not hmac.compare_digest(_b64url_encode(expected_sig), sig):
            return None
        payload = json.loads(_b64url_decode(body))
        if payload.get('exp', 0) < time.time():
            return None
        return payload
    except Exception:
        return None


def create_access_token(user_id: int, email: str, role: str) -> str:
    return _create_token({
        'sub': user_id,
        'email': email,
        'role': role,
        'type': 'access',
        'iat': int(time.time()),
        'exp': int(time.time()) + TOKEN_EXPIRY_HOURS * 3600,
    })


def create_refresh_token(user_id: int) -> str:
    token = secrets.token_urlsafe(48)
    expires = datetime.now() + timedelta(days=REFRESH_EXPIRY_DAYS)
    conn = get_db()
    # Remove old refresh tokens for this user
    conn.execute("DELETE FROM refresh_tokens WHERE user_id = ?", (user_id,))
    conn.execute(
        "INSERT INTO refresh_tokens (user_id, token, expires_at) VALUES (?,?,?)",
        (user_id, token, expires.isoformat())
    )
    conn.commit()
    conn.close()
    return token


# ─── Rate Limiting Helper ─────────────────────────────────────
def _check_rate_limit(email: str, ip: str) -> bool:
    """Block if 5+ failed attempts in the last 15 minutes."""
    conn = get_db()
    cutoff = (datetime.now() - timedelta(minutes=15)).isoformat()
    count = conn.execute(
        "SELECT COUNT(*) FROM login_attempts WHERE email=? AND success=0 AND attempted_at > ?",
        (email, cutoff)
    ).fetchone()[0]
    conn.close()
    return count >= 5


def _record_attempt(email: str, ip: str, success: bool):
    conn = get_db()
    conn.execute(
        "INSERT INTO login_attempts (email, ip_address, success) VALUES (?,?,?)",
        (email, ip, 1 if success else 0)
    )
    conn.commit()
    conn.close()


# ─── Auth Decorator ───────────────────────────────────────────
def require_auth(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        auth_header = request.headers.get('Authorization', '')
        if not auth_header.startswith('Bearer '):
            return jsonify({'error': 'Missing or invalid Authorization header'}), 401
        token = auth_header.split(' ', 1)[1]
        payload = _verify_token(token)
        if not payload or payload.get('type') != 'access':
            return jsonify({'error': 'Invalid or expired token'}), 401
        g.user_id = payload['sub']
        g.user_email = payload['email']
        g.user_role = payload['role']
        return f(*args, **kwargs)
    return decorated


def require_role(*roles):
    def decorator(f):
        @wraps(f)
        @require_auth
        def decorated(*args, **kwargs):
            if g.user_role not in roles:
                return jsonify({'error': 'Insufficient permissions'}), 403
            return f(*args, **kwargs)
        return decorated
    return decorator


# ─── Routes ──────────────────────────────────────────────────

@auth_bp.route('/api/auth/register', methods=['POST'])
def register():
    data = request.get_json(silent=True) or {}
    name = (data.get('name') or '').strip()
    email = (data.get('email') or '').strip().lower()
    password = data.get('password', '')
    role = data.get('role', 'analyst')

    # Validate
    errors = {}
    if not name:
        errors['name'] = 'Full name is required'
    if not email or '@' not in email:
        errors['email'] = 'Valid email is required'
    if len(password) < 8:
        errors['password'] = 'Password must be at least 8 characters'
    if role not in ('analyst', 'manager', 'admin'):
        errors['role'] = 'Invalid role'
    if errors:
        return jsonify({'errors': errors}), 422

    conn = get_db()
    existing = conn.execute("SELECT id FROM users WHERE email = ?", (email,)).fetchone()
    if existing:
        conn.close()
        return jsonify({'errors': {'email': 'Email already registered'}}), 409

    salt = secrets.token_hex(32)
    pw_hash = _hash_password(password, salt)

    conn.execute(
        "INSERT INTO users (name, email, password_hash, salt, role) VALUES (?,?,?,?,?)",
        (name, email, pw_hash, salt, role)
    )
    conn.commit()
    user_id = conn.execute("SELECT last_insert_rowid()").fetchone()[0]
    conn.close()

    access_token = create_access_token(user_id, email, role)
    refresh_token = create_refresh_token(user_id)

    return jsonify({
        'message': 'Account created successfully',
        'user': {'id': user_id, 'name': name, 'email': email, 'role': role},
        'access_token': access_token,
        'refresh_token': refresh_token,
        'expires_in': TOKEN_EXPIRY_HOURS * 3600,
    }), 201


@auth_bp.route('/api/auth/login', methods=['POST'])
def login():
    data = request.get_json(silent=True) or {}
    email = (data.get('email') or '').strip().lower()
    password = data.get('password', '')
    ip = request.remote_addr or 'unknown'

    if not email or not password:
        return jsonify({'error': 'Email and password are required'}), 400

    # Rate limit check
    if _check_rate_limit(email, ip):
        return jsonify({'error': 'Too many failed attempts. Try again in 15 minutes.'}), 429

    conn = get_db()
    user = conn.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()

    if not user or not _verify_password(password, user['salt'], user['password_hash']):
        conn.close()
        _record_attempt(email, ip, False)
        return jsonify({'error': 'Invalid email or password'}), 401

    if not user['is_active']:
        conn.close()
        return jsonify({'error': 'Account is deactivated. Contact support.'}), 403

    # Update last login
    conn.execute("UPDATE users SET last_login = ? WHERE id = ?",
                 (datetime.now().isoformat(), user['id']))
    conn.commit()
    conn.close()

    _record_attempt(email, ip, True)

    access_token = create_access_token(user['id'], user['email'], user['role'])
    refresh_token = create_refresh_token(user['id'])

    return jsonify({
        'message': 'Login successful',
        'user': {
            'id': user['id'],
            'name': user['name'],
            'email': user['email'],
            'role': user['role'],
            'last_login': user['last_login'],
        },
        'access_token': access_token,
        'refresh_token': refresh_token,
        'expires_in': TOKEN_EXPIRY_HOURS * 3600,
    })


@auth_bp.route('/api/auth/refresh', methods=['POST'])
def refresh():
    data = request.get_json(silent=True) or {}
    refresh_token = data.get('refresh_token', '')
    if not refresh_token:
        return jsonify({'error': 'Refresh token required'}), 400

    conn = get_db()
    row = conn.execute(
        "SELECT rt.*, u.email, u.role, u.is_active FROM refresh_tokens rt "
        "JOIN users u ON u.id = rt.user_id WHERE rt.token = ?",
        (refresh_token,)
    ).fetchone()

    if not row:
        conn.close()
        return jsonify({'error': 'Invalid refresh token'}), 401

    if datetime.fromisoformat(row['expires_at']) < datetime.now():
        conn.execute("DELETE FROM refresh_tokens WHERE token = ?", (refresh_token,))
        conn.commit()
        conn.close()
        return jsonify({'error': 'Refresh token expired. Please log in again.'}), 401

    if not row['is_active']:
        conn.close()
        return jsonify({'error': 'Account deactivated'}), 403

    conn.close()

    new_access = create_access_token(row['user_id'], row['email'], row['role'])
    return jsonify({'access_token': new_access, 'expires_in': TOKEN_EXPIRY_HOURS * 3600})


@auth_bp.route('/api/auth/logout', methods=['POST'])
@require_auth
def logout():
    data = request.get_json(silent=True) or {}
    refresh_token = data.get('refresh_token', '')
    if refresh_token:
        conn = get_db()
        conn.execute("DELETE FROM refresh_tokens WHERE token = ?", (refresh_token,))
        conn.commit()
        conn.close()
    return jsonify({'message': 'Logged out successfully'})


@auth_bp.route('/api/auth/me', methods=['GET'])
@require_auth
def me():
    conn = get_db()
    user = conn.execute(
        "SELECT id, name, email, role, last_login, created_at FROM users WHERE id = ?",
        (g.user_id,)
    ).fetchone()
    conn.close()
    if not user:
        return jsonify({'error': 'User not found'}), 404
    return jsonify(dict(user))


@auth_bp.route('/api/auth/change-password', methods=['POST'])
@require_auth
def change_password():
    data = request.get_json(silent=True) or {}
    current = data.get('current_password', '')
    new_pw = data.get('new_password', '')

    if len(new_pw) < 8:
        return jsonify({'error': 'New password must be at least 8 characters'}), 422

    conn = get_db()
    user = conn.execute("SELECT * FROM users WHERE id = ?", (g.user_id,)).fetchone()
    if not _verify_password(current, user['salt'], user['password_hash']):
        conn.close()
        return jsonify({'error': 'Current password is incorrect'}), 401

    salt = secrets.token_hex(32)
    pw_hash = _hash_password(new_pw, salt)
    conn.execute(
        "UPDATE users SET password_hash=?, salt=? WHERE id=?",
        (pw_hash, salt, g.user_id)
    )
    # Invalidate all refresh tokens
    conn.execute("DELETE FROM refresh_tokens WHERE user_id = ?", (g.user_id,))
    conn.commit()
    conn.close()
    return jsonify({'message': 'Password changed. Please log in again.'})


@auth_bp.route('/api/auth/users', methods=['GET'])
@require_role('admin')
def list_users():
    conn = get_db()
    users = conn.execute(
        "SELECT id, name, email, role, is_active, last_login, created_at FROM users ORDER BY created_at DESC"
    ).fetchall()
    conn.close()
    return jsonify([dict(u) for u in users])


@auth_bp.route('/api/auth/users/<int:user_id>/toggle', methods=['POST'])
@require_role('admin')
def toggle_user(user_id):
    if user_id == g.user_id:
        return jsonify({'error': 'Cannot deactivate yourself'}), 400
    conn = get_db()
    user = conn.execute("SELECT is_active FROM users WHERE id = ?", (user_id,)).fetchone()
    if not user:
        conn.close()
        return jsonify({'error': 'User not found'}), 404
    new_status = 0 if user['is_active'] else 1
    conn.execute("UPDATE users SET is_active = ? WHERE id = ?", (new_status, user_id))
    conn.commit()
    conn.close()
    return jsonify({'message': 'User status updated', 'is_active': new_status})
