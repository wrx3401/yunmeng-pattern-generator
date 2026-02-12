import React, { useState } from 'react';
import { Row, Col, Card, Slider, Select, Button, InputNumber, Space, Typography, Divider, message, Spin, Empty, Tag } from 'antd';
import { RocketOutlined, ReloadOutlined, ThunderboltOutlined, BuildOutlined, BgColorsOutlined, SettingOutlined } from '@ant-design/icons';
import axios from 'axios';

const { Text } = Typography;
const { Option } = Select;

const GenerationPanel = () => {
    const [loading, setLoading] = useState(false);
    const [imgUrl, setImgUrl] = useState(null);
    const [currentSeed, setCurrentSeed] = useState(null);

    const [params, setParams] = useState({
        style_intensity: 80,
        density: 60,
        symmetry: 70,
        color: '水墨黑',
        material: '青铜器',
        steps: 25,
        seed: -1
    });

    const handleGenerate = async () => {
        setLoading(true);
        try {
            const res = await axios.post('http://127.0.0.1:5000/api/generate', params);
            if (res.data.status === 'success') {
                setImgUrl(`data:image/png;base64,${res.data.image}`);
                setCurrentSeed(res.data.seed);
                message.success('云梦纹样织造完成！');
            }
        } catch (err) {
            message.error('生成失败，请确保后端 Flask 已启动');
        } finally {
            setLoading(false);
        }
    };

    return (
        /* 这里的 paddingTop: '20px' 决定了卡片距离顶部导航栏的距离 */
        <div style={{ paddingTop: '20px' }}>
            <Row gutter={24} style={{ display: 'flex', alignItems: 'stretch' }}>
                
                {/* 左侧控制面板 */}
                <Col span={9} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    <Card title={<span><SettingOutlined /> 结构参数</span>} size="small">
                        <div style={{ padding: '8px 0' }}>
                            <p>对称性 ({params.symmetry}%)</p>
                            <Slider value={params.symmetry} onChange={v => setParams({...params, symmetry: v})} />
                            <p>风格强度 ({params.style_intensity}%)</p>
                            <Slider value={params.style_intensity} onChange={v => setParams({...params, style_intensity: v})} />
                            <p>纹样密度 ({params.density}%)</p>
                            <Slider value={params.density} onChange={v => setParams({...params, density: v})} />
                        </div>
                    </Card>

                    <Card title={<span><BgColorsOutlined /> 文化语义</span>} size="small">
                        <Text strong>颜色方案</Text>
                        <Select style={{ width: '100%', marginTop: 8, marginBottom: 16 }} value={params.color} onChange={v => setParams({...params, color: v})}>
                            <Option value="水墨黑"><Tag color="#191b1be8">水墨黑</Tag></Option>
                            <Option value="朱砂红"><Tag color="#B22222">朱砂红</Tag></Option>
                            <Option value="赭石色"><Tag color="#A0522D">赭石色</Tag></Option>
                            <Option value="米白色"><Tag color="#F5F5DC" style={{color:'#666'}}>米白色</Tag></Option>
                            <Option value="明黄色"><Tag color="#FFD700" style={{color:'#000'}}>明黄色</Tag></Option>
                        </Select>
                        <Text strong>材质质感</Text>
                        <Select style={{ width: '100%', marginTop: 8 }} value={params.material} onChange={v => setParams({...params, material: v})}>
                            <Option value="青铜器">青铜器</Option>
                            <Option value="绢布">绢布</Option>
                            <Option value="陶器">陶器</Option>
                            <Option value="漆器">漆器</Option>
                            <Option value="玉石">玉石</Option>
                        </Select>
                    </Card>

                    {/* 稳定性卡片 - 高度自动撑开对齐 */}
                    <Card 
                        title={<span><BuildOutlined /> 稳定性调控</span>} 
                        size="small" 
                        style={{ flex: 1, display: 'flex', flexDirection: 'column' }}
                        styles={{ body: { flex: 1 } }}
                    >
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                            <section>
                                <Space align="center">
                                    <Text strong style={{ width: '80px' }}>迭代步数</Text>
                                    <InputNumber min={20} max={100} value={params.steps} onChange={(v) => setParams({...params, steps: v})} />
                                </Space>
                                <Text type="secondary" style={{ fontSize: '12px', marginLeft: '80px', display: 'block', marginTop: '4px' }}>
                                    影响细节精细度，步数越多细节越丰富但速度越慢。
                                </Text>
                            </section>

                            <section>
                                <Space align="center">
                                    <Text strong style={{ width: '80px' }}>随机种子</Text>
                                    <InputNumber 
                                        placeholder="6位数字"
                                        style={{ width: '120px' }} 
                                        value={params.seed === -1 ? '' : params.seed} 
                                        onChange={(v) => setParams({...params, seed: v || -1})} 
                                    />
                                    <Button icon={<ReloadOutlined />} onClick={() => setParams({...params, seed: Math.floor(Math.random()*900000)+100000})}>随机</Button>
                                    <Button type="link" danger size="small" onClick={() => setParams({...params, seed: -1})}>清除</Button>
                                </Space>
                                <Text type="secondary" style={{ fontSize: '12px', marginLeft: '80px', display: 'block', marginTop: '4px' }}>
                                    固定种子可重复生成高度一致的纹样。
                                </Text>
                            </section>
                        </div>
                    </Card>
                </Col>

                {/* 右侧展示区 */}
                <Col span={15} style={{ display: 'flex' }}>
                    <Card 
                        title={<span><RocketOutlined /> 生成结果展示区</span>} 
                        style={{ width: '100%', display: 'flex', flexDirection: 'column' }}
                        styles={{ 
                            body: { 
                                flex: 1, 
                                display: 'flex', 
                                alignItems: 'center', 
                                justifyContent: 'center', 
                                background: '#fafafa'
                            } 
                        }}
                        extra={
                            <Button 
                                type="primary" 
                                icon={<RocketOutlined />} 
                                loading={loading}
                                onClick={handleGenerate}
                                size="large"
                            >
                                开始生成您的云梦纹样
                            </Button>
                        }
                    >
                        {loading ? (
                            <div style={{ textAlign: 'center' }}>
                                <Spin size="large" />
                                <p style={{ marginTop: '20px', color: '#999' }}>正在驱动模型运算...</p>
                            </div>
                        ) : imgUrl ? (
                            <div style={{ textAlign: 'center' }}>
                                <img src={imgUrl} alt="Result" style={{ maxWidth: '100%', maxHeight: '650px', borderRadius: '8px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                                <div style={{ marginTop: '15px' }}>
                                    <Tag color="blue">当前种子: {currentSeed}</Tag>
                                </div>
                            </div>
                        ) : (
                            <Empty description="暂无生成的纹样，请点击右上方按钮开始" />
                        )}
                    </Card>
                </Col>
            </Row>
        </div>
    );
};

export default GenerationPanel;