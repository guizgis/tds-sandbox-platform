from services.control_plane_db import ensure_schema

if __name__ == '__main__':
    ensure_schema()
    print('control-plane database/schema initialized')
