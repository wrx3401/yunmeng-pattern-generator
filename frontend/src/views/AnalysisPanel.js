import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Statistic, Typography, Table, Tag, Spin, Alert } from 'antd';
import { TrophyOutlined, ExperimentOutlined, DashboardOutlined } from '@ant-design/icons';
import ReactECharts from 'echarts-for-react';
import * as echarts from 'echarts';
import axios from 'axios';

const { Title, Paragraph, Text } = Typography;

const AnalysisPanel = () => {
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState(null);
    
    // 初始化状态：使用空数据，等待后端填充
    const [stats, setStats] = useState({
        totalScore: 0,
        radarData: [0, 0, 0, 0, 0], // 雷达图的5个维度
        barData: [0, 0, 0],         // 柱状图的3个参数
        metrics: {
            avg_fid: 0,
            avg_sym: '0%',
            best_seed: '暂无',
            total_samples: 0
        }
    });

    // =========================================================================
    // 1. 获取真实数据 (Real Data Fetching)
    // =========================================================================
    useEffect(() => {
        const fetchRealData = async () => {
            try {
                setLoading(true);
                // 请求 app.py 中新写的 /api/analysis/report 接口
                const res = await axios.get('http://127.0.0.1:5000/api/analysis/report');
                
                if (res.data.status === 'success') {
                    setStats({
                        totalScore: res.data.total_score,
                        radarData: res.data.radar_data,
                        barData: res.data.bar_data,
                        metrics: res.data.metrics
                    });
                    setErrorMsg(null);
                } else if (res.data.status === 'empty') {
                    // 数据库为空时的处理
                    setErrorMsg("数据库暂无生成记录，请先前往“生成面板”制作一些纹样。");
                }
            } catch (err) {
                console.error("获取分析数据失败:", err);
                setErrorMsg("无法连接到分析服务，请检查后端 Python 是否运行。");
            } finally {
                setLoading(false);
            }
        };

        fetchRealData();
    }, []);

    // =========================================================================
    // 2. ECharts 图表配置 (Chart Options)
    // =========================================================================

    // 雷达图配置
    const getRadarOption = () => ({
        
        tooltip: {},
        radar: {
            indicator: [
                { name: '生成一致性\n(Consistency)', max: 100 },
                { name: '风格稳定性\n(Style Stability)', max: 100 },
                { name: '参数敏感性\n(Sensitivity)', max: 100 },
                { name: '运算响应速度', max: 100 },
                { name: '纹样多样性', max: 100 },
            ],
            radius: '65%',
            splitNumber: 4,
            splitArea: {
                areaStyle: {
                    color: ['#F5F9FF', '#EBF4FF', '#D6Eaff', '#C2E0FF']
                }
            }
        },
        series: [{
            name: '模型表现',
            type: 'radar',
            data: [
                {
                    value: stats.radarData, // 绑定真实数据
                    name: '当前模型表现',
                    areaStyle: { color: 'rgba(24, 144, 255, 0.4)' },
                    lineStyle: { color: '#1890ff', width: 2 },
                    itemStyle: { color: '#1890ff' }
                }
            ]
        }]
    });

    // 柱状图配置
    const getBarOption = () => ({
        title: {
            text: '参数高负载下的稳定性表现',
            left: 'center',
            textStyle: { fontSize: 16, fontWeight: '600' }
        },
        tooltip: {
            trigger: 'axis',
            axisPointer: { type: 'shadow' }
        },
        grid: { left: '3%', right: '4%', bottom: '10%', containLabel: true },
        xAxis: {
            type: 'category',
            data: ['风格强度 (Style)', '纹样密度 (Density)', '对称性 (Symmetry)'],
            axisLabel: { interval: 0 }
        },
        yAxis: {
            type: 'value',
            min: 0,
            max: 100,
            name: '稳定性得分'
        },
        series: [
            {
                name: '平均得分',
                type: 'bar',
                barWidth: '40%',
                data: stats.barData, // 绑定真实数据
                itemStyle: {
                    // 使用 echarts 核心库的渐变色
                    color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                        { offset: 0, color: '#83bff6' },
                        { offset: 0.5, color: '#188df0' },
                        { offset: 1, color: '#188df0' }
                    ])
                },
                label: { show: true, position: 'top', formatter: '{c}' }
            }
        ]
    });

    // 表格配置
    const columns = [
        { title: '关键评估指标', dataIndex: 'name', key: 'name', render: text => <b>{text}</b> },
        { title: '实测数值', dataIndex: 'val', key: 'val', render: text => <span style={{color: '#1890ff', fontWeight: 'bold'}}>{text}</span> },
        { title: '指标说明', dataIndex: 'note', key: 'note', render: text => <Text type="secondary" style={{fontSize: '12px'}}>{text}</Text> },
    ];

    const tableData = [
        { key: '1', name: '平均 FID Score', val: stats.metrics.avg_fid, note: '数值越低越接近秦汉传统风格 (0-50)' },
        { key: '2', name: '平均对称匹配度', val: stats.metrics.avg_sym, note: '反映纹样结构的物理规整程度' },
        { key: '3', name: '最佳稳定性种子', val: stats.metrics.best_seed, note: '系统推荐的最佳Seed' },
        { key: '4', name: '有效样本量', val: `${stats.metrics.total_samples} 组`, note: '数据库中的有效生成记录' },
    ];

    return (
        <div style={{ padding: '24px', background: '#f5f7fa', minHeight: '100vh' }}>
            <Spin spinning={loading} tip="正在分析数据库记录..." size="large">
                
                {/* 错误提示区 */}
                {errorMsg && (
                    <Alert
                        description={errorMsg}
                        type="warning"
                        showIcon
                        style={{ marginBottom: 24 }}
                    />
                )}

                {/* 1. 顶部：综合评分看板 */}
                <Card variant="borderless" style={{ marginBottom: 24, borderRadius: 8, boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
                    <Row gutter={24} align="middle">
                        <Col span={6} style={{ textAlign: 'center', borderRight: '1px solid #f0f0f0' }}>
                            <Statistic
                                title="综合稳定性评分 (Real-time)"
                                value={stats.totalScore}
                                precision={1}
                                formatter={{ 
                                    color: stats.totalScore > 80 ? '#3f8600' : (stats.totalScore > 60 ? '#faad14' : '#cf1322'), 
                                    fontSize: '56px', 
                                    fontWeight: 'bold',
                                    fontFamily: 'Arial'
                                }}
                                prefix={<TrophyOutlined />}
                            />
                            <Tag color={stats.totalScore > 80 ? "success" : "warning"} style={{ marginTop: 8 }}>
                                {stats.totalScore > 80 ? "等级: 优秀 (A)" : "等级: 待优化 (B)"}
                            </Tag>
                        </Col>
                        <Col span={18}>
                            <Title level={4} style={{ marginBottom: 8 }}>云梦秦汉卷云纹生成模型 · 实时评估报告</Title>
                            <Paragraph type="secondary" style={{ marginBottom: 0 }}>
                                本报告基于数据库中 <b>{stats.metrics.total_samples}</b> 条真实生成记录实时计算得出。
                                评分算法遵循论文定义的加权评估模型：
                                <Text code>Score = Symmetry(40%) + Style(40%) + Sensitivity(20%)</Text>
                            </Paragraph>
                        </Col>
                    </Row>
                </Card>

                {/* 2. 中部：可视化图表区 */}
                <Row gutter={24}>
                    {/* 左侧：雷达图 */}
                    <Col span={10}>
                        <Card 
                            variant="borderless"
                            style={{ borderRadius: 8, height: '420px', boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}
                            title={<><DashboardOutlined /> 多维能力评估 (Radar)</>} 
                        >
                            <ReactECharts option={getRadarOption()} style={{ height: '320px', width: '100%' }} />
                        </Card>
                    </Col>
                    
                    {/* 右侧：柱状图 */}
                    <Col span={14}>
                        <Card 
                            variant="borderless"
                            style={{ borderRadius: 8, height: '420px', boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}
                            title={<><ExperimentOutlined /> 参数稳定性分析 (Sensitivity)</>} 
                        >
                            <ReactECharts option={getBarOption()} style={{ height: '320px', width: '100%' }} />
                        </Card>
                    </Col>
                </Row>

                {/* 3. 底部：详细数据表格 */}
                <Row gutter={24} style={{ marginTop: 24 }}>
                    <Col span={24}>
                        <Card 
                            variant="borderless"
                            title="详细量化指标 (Quantitative Metrics)" 
                            style={{ borderRadius: 8, boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}
                        >
                            <Table 
                                columns={columns} 
                                dataSource={tableData} 
                                pagination={false} 
                                bordered // 表格保留边框通常更易读
                                size="middle"
                            />
                        </Card>
                    </Col>
                </Row>

            </Spin>
        </div>
    );
};

export default AnalysisPanel;