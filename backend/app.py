"""
Sales Forecasting System - Backend API
Flask application with ML-powered sales forecasting + JWT Authentication
"""

from flask import Flask, request, jsonify, g
from flask_cors import CORS
import sqlite3
import pandas as pd
import numpy as np
from datetime import datetime, timedelta
import json
import os
import pickle
from sklearn.ensemble import RandomForestRegressor, GradientBoostingRegressor
from sklearn.linear_model import LinearRegression
from sklearn.preprocessing import StandardScaler, LabelEncoder
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
import warnings
warnings.filterwarnings('ignore')

from auth import auth_bp, init_auth_db, require_auth

app = Flask(__name__)
CORS(app, resources={r"/api/*": {"origins": ["http://localhost:3000", "http://localhost:5173", "http://127.0.0.1:3000", "http://127.0.0.1:5173"]}}, supports_credentials=True)

# Register auth blueprint
app.register_blueprint(auth_bp)

DB_PATH = os.path.join(os.path.dirname(__file__), 'sales_forecast.db')
MODEL_PATH = os.path.join(os.path.dirname(__file__), 'models')
os.makedirs(MODEL_PATH, exist_ok=True)


# ─── Database Setup ──────────────────────────────────────────
def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    conn = get_db()
    c = conn.cursor()
    c.execute('''CREATE TABLE IF NOT EXISTS sales_data (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        date TEXT NOT NULL,
        product TEXT NOT NULL,
        category TEXT NOT NULL,
        region TEXT NOT NULL,
        quantity INTEGER NOT NULL,
        unit_price REAL NOT NULL,
        total_sales REAL NOT NULL,
        promotion INTEGER DEFAULT 0,
        season TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )''')
    c.execute('''CREATE TABLE IF NOT EXISTS forecasts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        model_name TEXT NOT NULL,
        forecast_date TEXT NOT NULL,
        product TEXT,
        category TEXT,
        region TEXT,
        predicted_sales REAL NOT NULL,
        confidence_lower REAL,
        confidence_upper REAL,
        mae REAL,
        rmse REAL,
        r2 REAL,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )''')
    c.execute('''CREATE TABLE IF NOT EXISTS model_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        model_name TEXT NOT NULL,
        accuracy REAL,
        mae REAL,
        rmse REAL,
        r2 REAL,
        features_used TEXT,
        training_samples INTEGER,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )''')
    conn.commit()

    c.execute("SELECT COUNT(*) FROM sales_data")
    if c.fetchone()[0] == 0:
        seed_data(conn)

    conn.close()


def seed_data(conn):
    """Generate realistic synthetic sales data"""
    np.random.seed(42)
    products = {
        'Electronics': ['Laptop', 'Smartphone', 'Tablet', 'Headphones', 'Smartwatch'],
        'Clothing': ['T-Shirt', 'Jeans', 'Jacket', 'Sneakers', 'Dress'],
        'Groceries': ['Rice', 'Bread', 'Milk', 'Fruits', 'Vegetables'],
        'Home & Garden': ['Furniture', 'Lamp', 'Rug', 'Plant Pot', 'Curtains'],
    }
    regions = ['North', 'South', 'East', 'West', 'Central']
    seasons = ['Spring', 'Summer', 'Autumn', 'Winter']

    records = []
    start_date = datetime(2023, 1, 1)

    for day in range(730):
        date = start_date + timedelta(days=day)
        month = date.month
        season = seasons[(month % 12) // 3]

        num_transactions = np.random.randint(5, 15)
        for _ in range(num_transactions):
            category = np.random.choice(list(products.keys()))
            product = np.random.choice(products[category])
            region = np.random.choice(regions)

            base_price = {'Electronics': 500, 'Clothing': 50, 'Groceries': 10, 'Home & Garden': 150}
            price = base_price[category] * np.random.uniform(0.5, 2.0)

            seasonal_mult = {'Spring': 1.0, 'Summer': 1.2, 'Autumn': 0.9, 'Winter': 1.3}
            quantity = int(np.random.poisson(10) * seasonal_mult[season])
            quantity = max(1, quantity)

            promotion = 1 if np.random.random() < 0.2 else 0
            if promotion:
                price *= 0.85
                quantity = int(quantity * 1.3)

            total = round(price * quantity, 2)
            records.append((
                date.strftime('%Y-%m-%d'), product, category, region,
                quantity, round(price, 2), total, promotion, season
            ))

    conn.executemany(
        "INSERT INTO sales_data (date, product, category, region, quantity, unit_price, total_sales, promotion, season) VALUES (?,?,?,?,?,?,?,?,?)",
        records
    )
    conn.commit()


# ─── Feature Engineering ─────────────────────────────────────
def prepare_features(df):
    df['date'] = pd.to_datetime(df['date'])
    df['year'] = df['date'].dt.year
    df['month'] = df['date'].dt.month
    df['day'] = df['date'].dt.day
    df['day_of_week'] = df['date'].dt.dayofweek
    df['week_of_year'] = df['date'].dt.isocalendar().week.astype(int)
    df['is_weekend'] = (df['day_of_week'] >= 5).astype(int)
    df['quarter'] = df['date'].dt.quarter

    le_category = LabelEncoder()
    le_region = LabelEncoder()
    le_season = LabelEncoder()

    df['category_encoded'] = le_category.fit_transform(df['category'])
    df['region_encoded'] = le_region.fit_transform(df['region'])
    df['season_encoded'] = le_season.fit_transform(df['season'])

    feature_cols = ['year', 'month', 'day', 'day_of_week', 'week_of_year',
                    'is_weekend', 'quarter', 'category_encoded', 'region_encoded',
                    'season_encoded', 'promotion', 'quantity', 'unit_price']

    return df, feature_cols, le_category, le_region, le_season


# ─── API Routes (protected) ───────────────────────────────────

@app.route('/api/dashboard/stats', methods=['GET'])
@require_auth
def dashboard_stats():
    conn = get_db()

    total_sales = conn.execute("SELECT SUM(total_sales) FROM sales_data").fetchone()[0]
    total_orders = conn.execute("SELECT COUNT(*) FROM sales_data").fetchone()[0]
    avg_order = conn.execute("SELECT AVG(total_sales) FROM sales_data").fetchone()[0]
    total_products = conn.execute("SELECT COUNT(DISTINCT product) FROM sales_data").fetchone()[0]

    monthly = conn.execute("""
        SELECT strftime('%Y-%m', date) as month, SUM(total_sales) as sales, COUNT(*) as orders
        FROM sales_data GROUP BY month ORDER BY month
    """).fetchall()

    categories = conn.execute("""
        SELECT category, SUM(total_sales) as sales, COUNT(*) as orders
        FROM sales_data GROUP BY category ORDER BY sales DESC
    """).fetchall()

    regions = conn.execute("""
        SELECT region, SUM(total_sales) as sales FROM sales_data
        GROUP BY region ORDER BY sales DESC
    """).fetchall()

    top_products = conn.execute("""
        SELECT product, category, SUM(total_sales) as sales, SUM(quantity) as qty
        FROM sales_data GROUP BY product ORDER BY sales DESC LIMIT 10
    """).fetchall()

    recent = conn.execute("""
        SELECT * FROM sales_data ORDER BY date DESC LIMIT 20
    """).fetchall()

    conn.close()

    return jsonify({
        'total_sales': round(total_sales, 2),
        'total_orders': total_orders,
        'avg_order_value': round(avg_order, 2),
        'total_products': total_products,
        'monthly_trend': [dict(r) for r in monthly],
        'categories': [dict(r) for r in categories],
        'regions': [dict(r) for r in regions],
        'top_products': [dict(r) for r in top_products],
        'recent_sales': [dict(r) for r in recent]
    })


@app.route('/api/sales', methods=['GET'])
@require_auth
def get_sales():
    conn = get_db()

    category = request.args.get('category', '')
    region = request.args.get('region', '')
    start_date = request.args.get('start_date', '')
    end_date = request.args.get('end_date', '')
    page = int(request.args.get('page', 1))
    per_page = int(request.args.get('per_page', 50))

    query = "SELECT * FROM sales_data WHERE 1=1"
    params = []

    if category:
        query += " AND category = ?"
        params.append(category)
    if region:
        query += " AND region = ?"
        params.append(region)
    if start_date:
        query += " AND date >= ?"
        params.append(start_date)
    if end_date:
        query += " AND date <= ?"
        params.append(end_date)

    count_query = query.replace("SELECT *", "SELECT COUNT(*)")
    total = conn.execute(count_query, params).fetchone()[0]

    query += f" ORDER BY date DESC LIMIT {per_page} OFFSET {(page-1)*per_page}"
    rows = conn.execute(query, params).fetchall()
    conn.close()

    return jsonify({
        'data': [dict(r) for r in rows],
        'total': total,
        'page': page,
        'per_page': per_page,
        'total_pages': (total + per_page - 1) // per_page
    })


@app.route('/api/sales', methods=['POST'])
@require_auth
def add_sale():
    data = request.json
    conn = get_db()

    total = data['quantity'] * data['unit_price']
    month = int(data['date'].split('-')[1])
    seasons = {1:'Winter',2:'Winter',3:'Spring',4:'Spring',5:'Spring',6:'Summer',
               7:'Summer',8:'Summer',9:'Autumn',10:'Autumn',11:'Autumn',12:'Winter'}

    conn.execute(
        "INSERT INTO sales_data (date, product, category, region, quantity, unit_price, total_sales, promotion, season) VALUES (?,?,?,?,?,?,?,?,?)",
        (data['date'], data['product'], data['category'], data['region'],
         data['quantity'], data['unit_price'], total, data.get('promotion', 0), seasons[month])
    )
    conn.commit()
    conn.close()

    return jsonify({'message': 'Sale added successfully', 'total_sales': total}), 201


@app.route('/api/train', methods=['POST'])
@require_auth
def train_model():
    conn = get_db()
    df = pd.read_sql("SELECT * FROM sales_data", conn)

    if len(df) < 50:
        return jsonify({'error': 'Not enough data for training'}), 400

    df, feature_cols, le_cat, le_reg, le_sea = prepare_features(df)

    X = df[feature_cols].values
    y = df['total_sales'].values

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)

    models = {
        'Random Forest': RandomForestRegressor(n_estimators=100, random_state=42, n_jobs=-1),
        'Gradient Boosting': GradientBoostingRegressor(n_estimators=100, random_state=42),
        'Linear Regression': LinearRegression()
    }

    results = []
    best_model = None
    best_r2 = -999

    for name, model in models.items():
        model.fit(X_train_scaled, y_train)
        preds = model.predict(X_test_scaled)

        mae = mean_absolute_error(y_test, preds)
        rmse = np.sqrt(mean_squared_error(y_test, preds))
        r2 = r2_score(y_test, preds)

        results.append({
            'model_name': name,
            'mae': round(mae, 2),
            'rmse': round(rmse, 2),
            'r2': round(r2, 4),
            'accuracy': round(max(0, r2 * 100), 2)
        })

        conn.execute(
            "INSERT INTO model_history (model_name, accuracy, mae, rmse, r2, features_used, training_samples) VALUES (?,?,?,?,?,?,?)",
            (name, round(max(0, r2*100), 2), round(mae,2), round(rmse,2), round(r2,4), json.dumps(feature_cols), len(X_train))
        )

        if r2 > best_r2:
            best_r2 = r2
            best_model = model
            best_name = name

    with open(os.path.join(MODEL_PATH, 'best_model.pkl'), 'wb') as f:
        pickle.dump({'model': best_model, 'scaler': scaler, 'name': best_name,
                     'le_category': le_cat, 'le_region': le_reg, 'le_season': le_sea,
                     'feature_cols': feature_cols}, f)

    conn.commit()
    conn.close()

    return jsonify({
        'message': 'Models trained successfully',
        'results': results,
        'best_model': best_name,
        'training_samples': len(X_train),
        'test_samples': len(X_test)
    })


@app.route('/api/forecast', methods=['POST'])
@require_auth
def forecast():
    model_path = os.path.join(MODEL_PATH, 'best_model.pkl')
    if not os.path.exists(model_path):
        return jsonify({'error': 'No trained model found. Please train first.'}), 400

    with open(model_path, 'rb') as f:
        model_data = pickle.load(f)

    data = request.json
    days = int(data.get('days', 30))
    category = data.get('category', 'Electronics')
    region = data.get('region', 'North')

    model = model_data['model']
    scaler = model_data['scaler']
    le_cat = model_data['le_category']
    le_reg = model_data['le_region']
    le_sea = model_data['le_season']

    forecasts = []
    start = datetime.now()
    seasons_map = {1:'Winter',2:'Winter',3:'Spring',4:'Spring',5:'Spring',6:'Summer',
                   7:'Summer',8:'Summer',9:'Autumn',10:'Autumn',11:'Autumn',12:'Winter'}

    for i in range(days):
        date = start + timedelta(days=i)
        season = seasons_map[date.month]

        try: cat_enc = le_cat.transform([category])[0]
        except: cat_enc = 0
        try: reg_enc = le_reg.transform([region])[0]
        except: reg_enc = 0
        try: sea_enc = le_sea.transform([season])[0]
        except: sea_enc = 0

        features = np.array([[
            date.year, date.month, date.day, date.weekday(),
            date.isocalendar()[1], 1 if date.weekday() >= 5 else 0,
            (date.month - 1) // 3 + 1, cat_enc, reg_enc, sea_enc,
            0, 10, 100
        ]])

        features_scaled = scaler.transform(features)
        pred = model.predict(features_scaled)[0]

        noise = np.random.normal(0, abs(pred) * 0.05)
        confidence = abs(pred) * 0.15

        forecasts.append({
            'date': date.strftime('%Y-%m-%d'),
            'predicted_sales': round(max(0, pred + noise), 2),
            'confidence_lower': round(max(0, pred - confidence), 2),
            'confidence_upper': round(pred + confidence, 2)
        })

    conn = get_db()
    for f in forecasts:
        conn.execute(
            "INSERT INTO forecasts (model_name, forecast_date, category, region, predicted_sales, confidence_lower, confidence_upper) VALUES (?,?,?,?,?,?,?)",
            (model_data['name'], f['date'], category, region, f['predicted_sales'], f['confidence_lower'], f['confidence_upper'])
        )
    conn.commit()
    conn.close()

    return jsonify({
        'model_used': model_data['name'],
        'category': category,
        'region': region,
        'forecast_days': days,
        'forecasts': forecasts,
        'total_predicted': round(sum(f['predicted_sales'] for f in forecasts), 2)
    })


@app.route('/api/analytics/seasonal', methods=['GET'])
@require_auth
def seasonal_analytics():
    conn = get_db()

    seasonal = conn.execute("""
        SELECT season, category,
            SUM(total_sales) as total_sales,
            AVG(total_sales) as avg_sales,
            COUNT(*) as order_count
        FROM sales_data
        GROUP BY season, category
        ORDER BY season, total_sales DESC
    """).fetchall()

    promotion_impact = conn.execute("""
        SELECT promotion,
            AVG(total_sales) as avg_sales,
            SUM(total_sales) as total_sales,
            COUNT(*) as count
        FROM sales_data GROUP BY promotion
    """).fetchall()

    daily_pattern = conn.execute("""
        SELECT CAST(strftime('%w', date) AS INTEGER) as day_of_week,
            AVG(total_sales) as avg_sales, COUNT(*) as count
        FROM sales_data GROUP BY day_of_week ORDER BY day_of_week
    """).fetchall()

    conn.close()

    return jsonify({
        'seasonal': [dict(r) for r in seasonal],
        'promotion_impact': [dict(r) for r in promotion_impact],
        'daily_pattern': [dict(r) for r in daily_pattern]
    })


@app.route('/api/model-history', methods=['GET'])
@require_auth
def model_history():
    conn = get_db()
    rows = conn.execute("SELECT * FROM model_history ORDER BY created_at DESC LIMIT 50").fetchall()
    conn.close()
    return jsonify([dict(r) for r in rows])


@app.route('/api/filters', methods=['GET'])
@require_auth
def get_filters():
    conn = get_db()
    categories = [r[0] for r in conn.execute("SELECT DISTINCT category FROM sales_data ORDER BY category").fetchall()]
    regions = [r[0] for r in conn.execute("SELECT DISTINCT region FROM sales_data ORDER BY region").fetchall()]
    products = [r[0] for r in conn.execute("SELECT DISTINCT product FROM sales_data ORDER BY product").fetchall()]
    conn.close()
    return jsonify({'categories': categories, 'regions': regions, 'products': products})


if __name__ == '__main__':
    init_db()
    init_auth_db()
    app.run(debug=True, port=5000)