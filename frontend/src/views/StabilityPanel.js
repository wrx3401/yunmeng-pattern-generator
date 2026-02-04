import React, { useState, useEffect } from 'react';
import { 
    Row, Col, Card, Table, Statistic, Progress, 
    Tag, Button, message, Space, Typography, Empty, Popconfirm 
} from 'antd';
import { 
    AreaChartOutlined, 
    ExperimentOutlined, 
    ReloadOutlined, 
    CheckCircleOutlined, 
    DeleteOutlined,
    ThunderboltOutlined,
    BarChartOutlined
} from '@ant-design/icons';
import axios from 'axios';

const { Text, Title } = Typography;

// 自定义格式化器，替代已弃用的 valueStyle
const colorfulFormatter = (value, color) => (
    <span style={{ color: color, fontWeight: 'bold' }}>{value}</span>
);

const StabilityPanel = () => {
    const [history, setHistory] = useState([]);
    const [stats, setStats] = useState({ 
        avgSymmetry: 0, 
        avgFID: 0, 
        total: 0, 
        bestSeed: 'N/A' 
    });
    const [loading, setLoading] = useState(false);

    // 获取历史数据并计算统计信息
    const fetchHistory = async () => {
        setLoading(true);
        try {
            const res = await axios.get('http://127.0.0.1:5000/api/history');
            const data = res.data;
            setHistory(data);
            
            if (data.length > 0) {
                // 计算平均对称性
                const totalSym = data.reduce((acc, curr) => acc + (curr.symmetry_score || 0), 0);
                
                // 计算平均 FID (排除无效值)
                const validFids = data.filter(item => item.fid_score > 0);
                const totalFid = validFids.reduce((acc, curr) => acc + curr.fid_score, 0);
                
                // 简单逻辑：寻找 FID 最低且对称性高的“最佳种子”
                const best = data.reduce((prev, curr) => {
                    const prevScore = (prev.symmetry_score || 0) - (prev.fid_score || 100);
                    const currScore = (curr.symmetry_score || 0) - (curr.fid_score || 100);
                    return currScore > prevScore ? prev : prev;
                }, data[0]);

                setStats({
                    avgSymmetry: (totalSym / data.length).toFixed(1),
                    avgFID: validFids.length ? (totalFid / validFids.length).toFixed(2) : 0,
                    total: data.length,
                    bestSeed: best ? best.seed : 'N/A'
                });
            }
        } catch (err) {
            message.error('获取历史记录失败，请检查后端服务');
        } finally {
            setLoading(false);
        }
    };

    // 删除记录
    const handleDelete = async (id) => {
        try {
            await axios.delete(`http://127.0.0.1:5000/api/history/${id}`);
            message.success('记录已移除');
            fetchHistory();
        } catch (err) {
            message.error('删除操作失败');
        }
    };

    useEffect(() => {
        fetchHistory();
    }, []);

    const columns = [
        {
            title: '种子 (Seed)',
            dataIndex: 'seed',
            key: 'seed',
            render: text => <Tag icon={<ThunderboltOutlined />} color="blue">{text}</Tag>,
            width: 120,
        },
        {
            title: '生成时间',
            dataIndex: 'created_at',
            key: 'created_at',
            render: text => <Text type="secondary" style={{ fontSize: '12px' }}>{text}</Text>,
            width: 180,
        },
        {
            title: '对称性评分',
            dataIndex: 'symmetry_score',
            key: 'symmetry_score',
            sorter: (a, b) => a.symmetry_score - b.symmetry_score,
            render: (score) => (
                <div style={{ width: 120 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px' }}>
                        <span>Symmetry</span>
                        <span>{score}%</span>
                    </div>
                    <Progress 
                        percent={score} 
                        size="small" 
                        showInfo={false}
                        strokeColor={score > 80 ? '#52c41a' : '#faad14'} 
                    />
                </div>
            ),
        },
        {
            title: 'FID 风格距离',
            dataIndex: 'fid_score',
            key: 'fid_score',
            sorter: (a, b) => a.fid_score - b.fid_score,
            render: (score) => (
                <Tag color={score < 50 ? 'green' : 'orange'} style={{ fontWeight: 'bold' }}>
                    {score || 'N/A'}
                </Tag>
            ),
        },
        {
            title: '操作',
            key: 'action',
            render: (_, record) => (
                <Popconfirm title="确定删除此条记录？" onConfirm={() => handleDelete(record.id)}>
                    <Button type="text" danger icon={<DeleteOutlined />} size="small" />
                </Popconfirm>
            ),
        },
    ];

    return (
        <div style={{ paddingTop: '20px' }}>
            <Row gutter={[24, 24]}>
                {/* 左侧：稳定性量化指标 */}
                <Col span={6}>
                    <Card 
                        title={<span><BarChartOutlined /> 稳定性概览</span>} 
                        variant="borderless" 
                        style={{ height: '100%', boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}
                    >
                        <Space direction="vertical" size={24} style={{ width: '100%' }}>
                            <Statistic 
                                title="平均对称性" 
                                value={stats.avgSymmetry} 
                                suffix="%" 
                                prefix={<ExperimentOutlined />}
                                formatter={(val) => colorfulFormatter(val, '#1890ff')}
                            />
                            
                            <Statistic 
                                title="平均 FID 距离" 
                                value={stats.avgFID} 
                                prefix={<AreaChartOutlined />}
                                formatter={(val) => colorfulFormatter(val, '#722ed1')}
                            />

                            <div style={{ padding: '16px', background: '#f6ffed', borderRadius: '8px', border: '1px solid #b7eb8f' }}>
                                <Statistic 
                                    title="✨ 最佳稳定性种子" 
                                    value={stats.bestSeed} 
                                    prefix={<CheckCircleOutlined />} 
                                    formatter={(val) => colorfulFormatter(val, '#389e0d')}
                                />
                            </div>

                            <Statistic title="数据采样总数" value={stats.total} />
                        </Space>
                    </Card>
                </Col>

                {/* 右侧：详细历史数据表格 */}
                <Col span={18}>
                    <Card 
                        title={<span><ReloadOutlined /> 纹样稳定性历史溯源</span>} 
                        extra={
                            <Button icon={<ReloadOutlined />} onClick={fetchHistory} loading={loading} type="link">
                                刷新数据
                            </Button>
                        }
                        variant="borderless"
                        style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}
                    >
                        <Table 
                            dataSource={history} 
                            columns={columns} 
                            rowKey="id" 
                            pagination={{ pageSize: 8 }} 
                            loading={loading}
                            size="middle"
                            locale={{ emptyText: <Empty description="暂无历史生成记录" /> }}
                        />
                    </Card>
                </Col>
            </Row>
        </div>
    );
};

export default StabilityPanel;