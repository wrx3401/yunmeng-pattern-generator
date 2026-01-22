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
        lora_name = "conewloha04_old2" 
        lora_weight = 0.8
        
        # 2. 基础提示词中加入 LoRA 触发语法
        # 注意：很多 LoRA 还有自己的触发词（Trigger Word），比如卷云纹 "featuring flowers and clouds"
        base_prompt = (
            f"<lora:{lora_name}:{lora_weight}>, (featuring flowers and clouds:1.5), "
            "ancient motif, flat design, symmetrical, traditional chinese art"
        )
        
        # 颜色映射
        color_tags = {
            "朱砂红": "cinnabar red, mineral colors",
            "青黛蓝": "cyan-blue, indigo tones",
            "赭石色": "ochre, earthy traditional palette",
            "米白色": "off-white, ancient paper texture",
            "明黄色": "bright yellow, imperial gold tones, mineral yellow pigments, vibrant ochre"
        }
        
        # 材质映射
        material_tags = {
            "青铜器": "oxidized bronze, green patina, metallic luster, ancient vessel surface",
            "绢布": "raw silk texture, textile weave, weathered fabric",
            "陶器": "terracotta, unglazed clay, rough earthy texture",
            "漆器": "traditional chinese lacquerware texture, polished red and black lacquer, high gloss surface, smooth oily luster, ancient lacquer vessel"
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