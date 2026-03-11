import streamlit as st
import requests

st.set_page_config(page_title="网页抓取代理", layout="wide")

st.title("🕷️ 网页抓取代理")

url = st.text_area("目标网址 (每行一个)", "https://example.com")

col1, col2 = st.columns(2)
with col1:
    mode = st.selectbox("抓取模式", ["single (单页)", "recursive (递归)"])
    depth = st.slider("抓取深度", 1, 5, 1)

with col2:
    resource_types = st.multiselect("资源类型", ["text", "image", "video"], default=["text", "image"])
    delay = st.number_input("延迟 (毫秒)", 500, 5000, 1000)

if st.button("开始抓取", type="primary"):
    if not url:
        st.error("请输入网址")
    else:
        # Clear previous task results from session state
        for key in ['processed_data', 'output_path', 'excel_path', 'task_id']:
            if key in st.session_state:
                del st.session_state[key]
        
        # Convert mode back to internal value
        internal_mode = "recursive" if "recursive" in mode else "single"
        
        payload = {
            "url": url,
            "mode": internal_mode,
            "depth": depth,
            "resource_types": resource_types,
            "delay": delay
        }
        try:
            response = requests.post("http://localhost:8000/api/scrape/start", json=payload)
            if response.status_code == 200:
                task_data = response.json()
                st.session_state['task_id'] = task_data['task_id']
                st.success(f"任务已启动! ID: {task_data['task_id']}")
                st.switch_page("pages/1_Progress.py")
            else:
                st.error(f"启动任务失败: {response.text}")
        except Exception as e:
            st.error(f"连接错误: {e}. 请确保后端服务正在运行。")
