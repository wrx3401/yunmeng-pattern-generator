import React from 'react';
import { Layout, Menu, ConfigProvider } from 'antd';
import GenerationPanel from './views/GenerationPanel';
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
            defaultSelectedKeys={['2']}
            items={[
              { key: '1', label: '纹样生成' },
              { key: '2', label: '稳定性控制' },
              { key: '3', label: '结果分析' },
            ]}
          />
        </Header>
        <Content style={{ padding: '0 50px', marginTop: '24px' }}>
          <div className="site-layout-content">
            {/* 目前直接显示生成面板，后续可根据 Menu 的 key 做路由切换 */}
            <GenerationPanel />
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