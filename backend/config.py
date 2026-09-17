import os
from datetime import timedelta

class Config:
    BASE_DIR = os.path.dirname(os.path.abspath(__file__))
    SECRET_KEY = os.environ.get('SECRET_KEY', 'lanshare-secret-key-2025')
    UPLOAD_FOLDER = os.environ.get('UPLOAD_FOLDER', os.path.join(BASE_DIR, 'uploads'))
    DATA_FOLDER = os.environ.get('DATA_FOLDER', os.path.join(BASE_DIR, 'data'))
    DATABASE_PATH = os.environ.get('DATABASE_PATH', os.path.join(DATA_FOLDER, 'lanshare.db'))
    SETTINGS_FILE = os.path.join(DATA_FOLDER, 'settings.json')
    MAX_CONTENT_LENGTH = None  # 无文件大小限制
    
    # WebSocket配置
    SOCKETIO_ASYNC_MODE = 'threading'
    
    # 支持的文件类型（已取消限制，支持所有类型）
    ALLOWED_EXTENSIONS = set()  # 空集合表示支持所有类型
    
    # 自动清理设置
    AUTO_CLEAN_DAYS = int(os.environ.get('AUTO_CLEAN_DAYS', 7))