import streamlit as st
import requests
import time

st.set_page_config(page_title="抓取进度", layout="wide")

st.title("📊 任务进度")

if 'task_id' not in st.session_state:
    st.warning("没有活动任务。请从主页开始任务。")
    if st.button("返回主页"):
        st.switch_page("Home.py")
    st.stop()

task_id = st.session_state['task_id']
st.info(f"任务 ID: {task_id}")

progress_bar = st.progress(0)
status_placeholder = st.empty()
stats_placeholder = st.empty()

stop_btn = st.button("停止监控 (任务将继续后台运行)")

while not stop_btn:
    try:
        response = requests.get(f"http://localhost:8000/api/scrape/progress/{task_id}")
        if response.status_code == 200:
            data = response.json()
            status = data['status']
            
            status_placeholder.markdown(f"**状态:** {status.upper()}")
            
            with stats_placeholder.container():
                col1, col2, col3, col4 = st.columns(4)
                col1.metric("总资源数", data['total_resources'])
                col2.metric("文本", data['text_count'])
                col3.metric("图片", data['image_count'])
                col4.metric("视频", data['video_count'])
            
            if status == "completed":
                progress_bar.progress(100)
                st.success("抓取完成!")
                time.sleep(1)
                st.switch_page("pages/2_Results.py")
                break
            elif status == "failed":
                st.error("抓取失败。")
                break
            else:
                # Mock progress for now as backend doesn't return percentage yet
                progress_bar.progress(50) 
                time.sleep(2)
        else:
            st.error("无法获取进度")
            break
    except Exception as e:
        st.error(f"连接错误: {e}")
        time.sleep(5)
