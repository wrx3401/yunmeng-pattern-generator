import base64
import sqlite3
import json
import datetime
import os
import traceback
from flask import Flask, request, jsonify
from flask_cors import CORS
from services.sd_api import SDService
from analysis import calculate_symmetry_score
from analysis import calculate_symmetry_score, calculate_fid_proxy

app = Flask(__name__)
CORS(app) 

DB_PATH = 'yunmeng.db'

def init_db_auto():
    """启动时自动运行：如果没有表，就创建一个"""
    print(f"正在检查数据库: {DB_PATH} ...")
    try:
        conn = sqlite3.connect(DB_PATH)
        c = conn.cursor()
        
        # 强制创建 history 表 (如果不存在)
        # 这里的字段必须和下面 INSERT 的时候一一对应
        c.execute('''CREATE TABLE IF NOT EXISTS history
                     (id INTEGER PRIMARY KEY AUTOINCREMENT,
                      seed INTEGER,
                      params TEXT,
                      image_base64 TEXT,
                      symmetry_score REAL,
                      fid_score REAL,
                      created_at TEXT)''')
        
        conn.commit()
        conn.close()
        print("数据库表 'history' 准备就绪！")
    except Exception as e:
        print(f" 数据库初始化失败: {e}")

init_db_auto()
# 初始化 SD 服务
sd_service = SDService()


@app.route('/api/generate', methods=['POST'])
def generate():
    print("\n>>> [1] 收到前端请求，准备调用 SD...")
    try:
        params = request.json
        
        # 1. 调用 SD
        result = sd_service.call_sd(params)
        
        if result is None:
            return jsonify({'status': 'error', 'message': 'SD 连接失败'}), 503

        # 2. 智能提取图片 (兼容各种 SD 版本)
        img_b64 = None
        seed = 0
        
        # 判断返回格式
        if 'images' in result and len(result['images']) > 0:
            # 原生格式
            img_b64 = result['images'][0]
            try:
                info = json.loads(result.get('info', '{}'))
                seed = info.get('seed', params.get('seed', 0))
            except:
                seed = params.get('seed', 0)
        elif result.get('status') == 'success':
            # 封装格式
            img_b64 = result['image']
            seed = result.get('seed', 0)
        else:
            return jsonify({'status': 'error', 'message': 'SD 返回格式不正确'}), 500

        # =========== ➕ 新增：保存图片到本地 output 文件夹 ===========
        output_dir = 'output'
        if not os.path.exists(output_dir):
            os.makedirs(output_dir)
        
        # 生成唯一文件名 (用时间戳+种子)
        timestamp = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
        filename = f"{output_dir}/img_{timestamp}_{seed}.png"
        
        # 解码并保存
        if img_b64:
            with open(filename, "wb") as f:
                # 如果 base64 带头(data:image...)需要去掉，这里假设 SD 返回的是纯 base64
                if "," in img_b64:
                    f.write(base64.b64decode(img_b64.split(",")[1]))
                else:
                    f.write(base64.b64decode(img_b64))
            print(f"💾 图片已保存到本地: {filename}")


        # 3. 写入数据库
        print(">>> [2] 图片获取成功，正在计算评分...")
        
        # ==========================================
        # 👇 [修改这里] 开始真正计算分数 👇
        # ==========================================
        sym_score = 0
        fid_score = 0
        
        try:
            # 1. 计算对称性
            sym_score = calculate_symmetry_score(img_b64)
            print(f"📊 对称性得分: {sym_score}%")
            
            # 2. 计算 FID (纹理复杂度)
            fid_score = calculate_fid_proxy(img_b64)
            print(f"📊 FID/纹理得分: {fid_score}")
            
        except Exception as e:
            print(f"⚠️ 分数计算失败 (已忽略): {e}")
        # ==========================================

        # 写入数据库
        
        try:
            conn = sqlite3.connect(DB_PATH)
            c = conn.cursor()
            # 存入数据
            c.execute("INSERT INTO history (seed, params, image_base64, symmetry_score, fid_score, created_at) VALUES (?, ?, ?, ?, ?, ?)",
                      (seed, json.dumps(params), img_b64, sym_score, fid_score, datetime.datetime.now().strftime("%Y-%m-%d %H:%M")))
            conn.commit()
            conn.close()
            print(">>> [3] 数据库写入成功！")
        except Exception as e:
            print(f" 数据库写入失败 (不影响出图): {e}")

        # 4. 返回结果
        return jsonify({
            'status': 'success',
            'image': img_b64,
            'seed': seed,
            'symmetry_score': sym_score,
            'fid_score': fid_score
        })

    except Exception as e:
        traceback.print_exc()
        return jsonify({'status': 'error', 'message': str(e)}), 500

# 获取历史记录
@app.route('/api/history', methods=['GET'])
def get_history():
    try:
        conn = sqlite3.connect(DB_PATH)
        conn.row_factory = sqlite3.Row
        c = conn.cursor()
        c.execute("SELECT id, seed, params, image_base64, symmetry_score, fid_score, created_at FROM history ORDER BY created_at DESC")
        rows = c.fetchall()
        result = [dict(row) for row in rows]
        conn.close()
        return jsonify(result)
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# 删除历史记录
@app.route('/api/history/<int:item_id>', methods=['DELETE'])
def delete_history(item_id):
    try:
        conn = sqlite3.connect(DB_PATH)
        c = conn.cursor()
        c.execute("DELETE FROM history WHERE id = ?", (item_id,))
        conn.commit()
        conn.close()
        return jsonify({'status': 'success'})
    except Exception as e:
        return jsonify({'status': 'error', 'message': str(e)}), 500

if __name__ == '__main__':
    print("后端启动中...")
    app.run(debug=True, port=5000)