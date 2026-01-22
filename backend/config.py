import os

class Config:
    # Stable Diffusion WebUI API 地址
    SD_API_URL = "http://127.0.0.1:7860/sdapi/v1/txt2img"
    
    # 数据库路径
    BASE_DIR = os.path.abspath(os.path.dirname(__file__))
    DATABASE_PATH = os.path.join(BASE_DIR, 'database', 'yunmeng.db')
    
    # 生成图片保存目录
    OUTPUT_DIR = os.path.join(BASE_DIR, 'output')
    
    # 默认生成参数
    DEFAULT_PARAMS = {
        "width": 512,
        "height": 512,
        "steps": 50,
        "sampler_name": "Euler a",
        "cfg_scale": 7.0
    }

# 确保输出目录存在
if not os.path.exists(Config.OUTPUT_DIR):
    os.makedirs(Config.OUTPUT_DIR)