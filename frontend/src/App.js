import React, { useState } from 'react'; // 【修改1】引入 useState
import { Layout, Menu, ConfigProvider } from 'antd';

// 引入组件
import GenerationPanel from './views/GenerationPanel';
import StabilityPanel from './views/StabilityPanel'; 

import './App.css';

const { Header, Content, Footer } = Layout;

// 设置系统主题色为秦汉风格的深青色/玄色调
const themeConfig = {
  token: {
    colorPrimary: '#1890ff',
    borderRadius: 4,
  },
};

function App() {
  // 定义状态，默认显示 '1' (纹样生成)
  const [currentKey, setCurrentKey] = useState('1');

  // 菜单点击处理函数
  const handleMenuClick = (e) => {
    setCurrentKey(e.key);
  };

  // 渲染函数：根据当前 Key 决定渲染哪个组件
  const renderContent = () => {
    switch (currentKey) {
      case '1':
        return <GenerationPanel />;
      case '2':
        return <StabilityPanel />;
      case '3':
        return <div style={{ textAlign: 'center', padding: 50, color: '#aaa' }}>结果分析模块正在开发中...</div>;
      default:
        return <GenerationPanel />;
    }
  };

  return (
    <ConfigProvider theme={themeConfig}>
      <Layout className="layout" style={{ minHeight: '100vh' }}>
        <Header style={{ display: 'flex', alignItems: 'center', background: '#001529' }}>
          <div className="logo" style={{ color: 'white', fontWeight: 'bold', marginRight: '30px', fontSize: '18px' }}>
            云梦秦汉卷云纹生成器
          </div>
          <Menu
            theme="dark"
            mode="horizontal"
            // 绑定当前选中的 Key
            selectedKeys={[currentKey]}
            // 绑定点击事件
            onClick={handleMenuClick}
            items={[
              { key: '1', label: '纹样生成' },
              { key: '2', label: '稳定性控制' },
              { key: '3', label: '结果分析' },
            ]}
          />
        </Header>
        <Content style={{ padding: '0 50px', marginTop: '24px' }}>
          <div className="site-layout-content">
            {renderContent()}
          </div>
        </Content>
        <Footer style={{ textAlign: 'center' }}>
          云梦秦汉卷云纹数字化生成系统 ©2026 基于 Stable Diffusion 扩散模型
        </Footer>
      </Layout>
    </ConfigProvider>
  );
}

export default App;