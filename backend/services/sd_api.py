import requests
import base64
import os
from config import Config

class SDService:
    def __init__(self):
        self.url = Config.SD_API_URL

    def _build_prompt(self, params):
        """将前端参数映射为 Prompt 提示词"""
        # 1. 定义 LoRA 名称和权重 (请替换为你实际的文件名)
        lora_name = "yunmeng_cloud" 
        lora_weight = 0.8
        
        # 2. 基础提示词中加入 LoRA 触发语法
        base_prompt = (
            f"<lora:{lora_name}:{lora_weight}>, "
            "ancient motif, flat design, dynamic flow, traditional chinese art"
        )
        
        # 颜色映射
        color_tags = {
            "水墨黑": "monochrome, greyscale, ink black, carbon black, high contrast", # 对应拓片和墨迹线稿
            "朱砂红": "cinnabar red, traditional red lacquer color, mineral pigment", # 对应漆器和服饰主色
            "赭石色": "ochre, earthy brown, ancient pottery pigment",             # 对应陶器和古旧纸张
            "米白色": "off-white, ancient paper texture, weathered parchment",     # 对应背景色
            "明黄色": "bright yellow, imperial gold, vibrant golden silk thread"    # 专门对应皇家服饰
        }
        
        # 材质映射
        material_tags = {
            "青铜器": "bronze tripod ding pattern, antique bronze texture",
            "绢布": "imperial embroidery, silk fabric texture, raised thread, gold brocade, textile weave",
            "陶器": "terracotta texture, unglazed clay, earthen pottery surface, matte finish, wadang",
            "漆器": "lacquer painting, lacquerware pattern, lacquer box motif, smooth oily luster, red and black aesthetic, reflective surface",
            "玉石":"jade disk, jade carving texture, jade carving, stone relief style"
        }

        # 拼接提示词
        prompt = f"{base_prompt}, {color_tags.get(params['color'], '')}, {material_tags.get(params['material'], '')}"
        
        # 根据“风格强度”调整权重 (0-100 映射)
        strength = params.get('style_intensity', 80) / 100
        prompt += f", (highly detailed traditional style: {strength})"
        
        return prompt

    def call_sd(self, params):
        """调用本地 SD WebUI API """
        payload = {
            "prompt": self._build_prompt(params),
            # 增加极其严格的负面提示词，排除动漫风格
            "negative_prompt": "easynegative, (anime:1.2), (illustration:1.2), (cartoon:1.2), (2d:1.2), girl, person, human, face, character, (sketch:1.2)",
            
            "steps": params.get('steps', Config.DEFAULT_PARAMS['steps']),
            "sampler_name": params.get('sampler', Config.DEFAULT_PARAMS['sampler_name']),
            "seed": params.get('seed', -1), # -1 代表随机种子
            "cfg_scale": 7.0,
            "width": 512,
            "height": 512,
            "override_settings": {
            
            "sd_model_checkpoint": "sd1.5\anything-v5.safetensors [7f96a1a9ca]", 
            "sd_vae": "animevae.pt" # 或者设为 None
        }
        }

        try:
            response = requests.post(self.url, json=payload, timeout=60)
            if response.status_code == 200:
                return response.json()
            return None
        except Exception as e:
            print(f"SD API 连接失败: {e}")
            return None

    def save_image(self, b64_string, filename):
        """将 Base64 图片保存为本地文件"""
        path = os.path.join(Config.OUTPUT_DIR, filename)
        with open(path, "wb") as f:
            f.write(base64.b64decode(b64_string))
        return path