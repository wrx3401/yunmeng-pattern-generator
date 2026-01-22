import sqlite3
from config import Config
import json

def init_db():
    """初始化 SQLite 数据库"""
    conn = sqlite3.connect(Config.DATABASE_PATH)
    cursor = conn.cursor()
    
    # 创建历史记录表
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            seed INTEGER,
            params_json TEXT,      -- 存储所有输入的 JSON 字符串
            img_path TEXT,         -- 生成图片的本地路径
            stability_score REAL,  -- 预留稳定性评分字段 [cite: 12]
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    conn.commit()
    conn.close()

def save_record(seed, params, img_path, score=0.0):
    """保存一次生成记录"""
    conn = sqlite3.connect(Config.DATABASE_PATH)
    cursor = conn.cursor()
    cursor.execute(
        "INSERT INTO history (seed, params_json, img_path, stability_score) VALUES (?, ?, ?, ?)",
        (seed, json.dumps(params), img_path, score)
    )
    conn.commit()
    conn.close()