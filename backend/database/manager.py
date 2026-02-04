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
            params TEXT,      -- 存储所有输入的 JSON 字符串
            img_base64 TEXT,         -- 生成图片的本地路径
            symmetry_score REAL,   -- 对称性评分字段
            fid_score REAL,        -- 稳定性评分字段
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    conn.commit()
    conn.close()

if __name__ == '__main__':
    init_db()