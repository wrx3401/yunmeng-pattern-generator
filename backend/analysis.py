import cv2
import numpy as np
import base64
import os
import torch
import torch.nn as nn
from torchvision import models, transforms
from PIL import Image
import io

# --- 全局变量：模型和标准图特征 ---
_inception_model = None
_standard_features = None
device = torch.device("cuda" if torch.cuda.is_available() else "cpu")

def base64_to_cv2(base64_string):
    """Base64 转 OpenCV 格式"""
    try:
        if ',' in base64_string:
            base64_string = base64_string.split(',')[1]
        img_data = base64.b64decode(base64_string)
        nparr = np.frombuffer(img_data, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        return img
    except:
        return None

def base64_to_pil(base64_string):
    """Base64 转 PIL 格式 (PyTorch 需要这个格式)"""
    try:
        if ',' in base64_string:
            base64_string = base64_string.split(',')[1]
        img_data = base64.b64decode(base64_string)
        image = Image.open(io.BytesIO(img_data)).convert('RGB')
        return image
    except:
        return None

def load_inception_model():
    """初始化加载 InceptionV3 模型"""
    global _inception_model
    if _inception_model is None:
        print("⏳ 正在加载 InceptionV3 模型 (首次运行需要下载，请耐心等待)...")
        try:
            # 加载预训练模型
            model = models.inception_v3(pretrained=True, transform_input=False)
            # 去掉最后的全连接层，只取特征层
            model.fc = nn.Identity()
            model.eval()
            model.to(device)
            _inception_model = model
            print("✅ InceptionV3 模型加载完成")
        except Exception as e:
            print(f"❌ 模型加载失败 (可能是网络问题): {e}")
            return None
    return _inception_model

def get_image_features(img_pil):
    """提取单张图片的特征向量"""
    model = load_inception_model()
    if model is None: return None

    # 预处理：缩放到 299x299 并归一化
    preprocess = transforms.Compose([
        transforms.Resize(299),
        transforms.CenterCrop(299),
        transforms.ToTensor(),
        transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
    ])
    
    input_tensor = preprocess(img_pil).unsqueeze(0).to(device)
    
    with torch.no_grad():
        if torch.cuda.is_available():
            features = model(input_tensor)[0] # InceptionV3返回多个输出，取第一个
        else:
            features = model(input_tensor)
            
    return features.cpu().numpy().flatten()

def load_standard_features():
    """加载标准参考图的特征"""
    global _standard_features
    if _standard_features is not None:
        return _standard_features
    
    # 路径：项目根目录下的 references/standard.png
    # 假设 analysis.py 和 app.py 在同一级
    ref_path = os.path.join("references", "standard.png")
    
    if not os.path.exists(ref_path):
        # 尝试回退一层找 (防止目录结构差异)
        ref_path = os.path.join("..", "references", "standard.png")
    
    if os.path.exists(ref_path):
        try:
            img = Image.open(ref_path).convert('RGB')
            _standard_features = get_image_features(img)
            print(f"✅ 已加载标准参考图特征: {ref_path}")
        except Exception as e:
            print(f"⚠️ 读取标准图失败: {e}")
    else:
        print(f"⚠️ 未找到标准图: {ref_path}，FID 将始终为 0")
    
    return _standard_features

# ================= 核心计算函数 =================

def calculate_symmetry_score(base64_img):
    """计算对称性 (保持不变)"""
    try:
        img = base64_to_cv2(base64_img)
        if img is None: return 0
        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
        flipped = cv2.flip(gray, 1)
        diff = cv2.absdiff(gray, flipped)
        score = 100 - (np.mean(diff) / 2.55) * 1.5
        return round(max(0, min(100, score)), 1)
    except:
        return 0

def calculate_fid_proxy(base64_img):
    """
    【真实 FID 计算】
    计算 生成图 与 references/standard.png 的特征距离。
    注意：这里计算的是 'Single Image FID' (特征向量的欧氏距离)。
    数值越小 = 越接近标准图。
    """
    try:
        # 1. 确保模型和标准特征已就绪
        load_inception_model()
        std_feat = load_standard_features()
        
        if std_feat is None:
            return 999.0 # 如果没有标准图，返回最大距离
            
        # 2. 获取当前生成图的特征
        img_pil = base64_to_pil(base64_img)
        if img_pil is None: return 0
        
        gen_feat = get_image_features(img_pil)
        
        if gen_feat is None: return 0

        # 3. 计算欧氏距离 (Euclidean Distance)
        # FID = ||mu_1 - mu_2||^2 (简化版，针对单图对单图)
        dist = np.linalg.norm(std_feat - gen_feat)
        
        # 将距离标准化一下，方便显示 (通常距离在 10-100 之间)
        return round(float(dist), 2)
        
    except Exception as e:
        print(f"⚠️ FID 计算出错: {e}")
        return 0