from flask import Flask, request, jsonify
from flask_cors import CORS
from services.sd_api import SDService
from database.manager import init_db, save_record
import uuid

app = Flask(__name__)
CORS(app) # 解决跨域问题

# 初始化
sd_service = SDService()
init_db()

@app.route('/api/generate', methods=['POST'])
def generate():
    user_params = request.json
    
    # 1. 调用 SD 模型生成
    sd_result = sd_service.call_sd(user_params)
    
    if not sd_result:
        return jsonify({"status": "error", "message": "SD 服务无响应"}), 500
    
    # 2. 获取图片数据和实际种子
    b64_img = sd_result['images'][0]
    import json
    info = json.loads(sd_result['info'])
    actual_seed = info['seed']
    
    # 3. 持久化存储 
    img_name = f"{uuid.uuid4()}.png"
    img_path = sd_service.save_image(b64_img, img_name)
    save_record(actual_seed, user_params, img_path)
    
    # 4. 返回结果给前端展示区
    return jsonify({
        "status": "success",
        "image": b64_img,
        "seed": actual_seed
    })

if __name__ == '__main__':
    # 运行在 5000 端口
    app.run(port=5000, debug=True)