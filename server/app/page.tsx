'use client';

import { useState, useEffect } from 'react';
import { Layout, Card, List, Button, Tag, message, Space, Popconfirm } from 'antd';
import { ReloadOutlined, DeleteOutlined } from '@ant-design/icons';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import styles from './page.module.css';

const { Header, Content } = Layout;

interface Client {
  id: string;
  name: string;
  url: string;
  ip?: string;
  connectionType: string;
  status: 'online' | 'offline';
  platform?: {
    system?: string;
  };
  lastSeen?: string;
  registeredAt?: string;
}

export default function Home() {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    loadClients();
    // 定期刷新
    const interval = setInterval(loadClients, 5000);
    return () => clearInterval(interval);
  }, []);

  // 调试：检查数据格式
  useEffect(() => {
    if (clients.length > 0) {
      console.log('第一个客户端数据:', clients[0]);
      console.log('客户端数据类型:', typeof clients);
      console.log('是否为数组:', Array.isArray(clients));
    }
  }, [clients]);

  useEffect(() => {
    console.log('客户端状态更新:', clients);
  }, [clients]);

  const loadClients = async () => {
    try {
      setLoading(true);
      const response = await axios.get('/api/clients');
      console.log('API响应:', response.data);
      if (response.data.success) {
        const clientsList = response.data.clients || [];
        console.log('客户端列表:', clientsList);
        setClients(clientsList);
      } else {
        console.error('API返回失败:', response.data);
        message.error('加载客户端列表失败: ' + (response.data.error || '未知错误'));
      }
    } catch (error: any) {
      console.error('加载客户端列表错误:', error);
      message.error('加载客户端列表失败: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await axios.delete(`/api/clients/${id}`);
      message.success('客户端已删除');
      loadClients();
    } catch (error: any) {
      message.error('删除失败: ' + error.message);
    }
  };

  const handleDoubleClick = (client: Client) => {
    router.push(`/clients/${client.id}`);
  };

  return (
    <Layout className={styles.layout}>
      <Header className={styles.header}>
        <h1 className={styles.title}>C2 Server 管理平台</h1>
        <Button icon={<ReloadOutlined />} onClick={loadClients} loading={loading}>
          刷新
        </Button>
      </Header>
      <Content className={styles.content}>
        <Card>
          <div style={{ marginBottom: 16, color: '#666', fontSize: '14px' }}>
            {loading ? '加载中...' : (
              <>
                共 {clients.length} 个客户端
                {' | '}
                在线: <span style={{ color: '#52c41a' }}>{clients.filter(c => c.status === 'online').length}</span>
                {' | '}
                离线: <span style={{ color: '#ff4d4f' }}>{clients.filter(c => c.status === 'offline').length}</span>
              </>
            )}
          </div>
          <List
            dataSource={clients}
            loading={loading}
            locale={{ 
              emptyText: (
                <div className={styles.empty}>
                  <p>暂无客户端连接</p>
                  <p style={{ color: '#999', fontSize: '12px' }}>
                    客户端启动后会自动注册到这里
                  </p>
                </div>
              )
            }}
            renderItem={(item) => (
              <List.Item
                key={item.id}
                className={styles.listItem}
                onDoubleClick={() => handleDoubleClick(item)}
                actions={[
                  <Popconfirm
                    key="delete"
                    title="确定要删除这个客户端吗？"
                    onConfirm={() => handleDelete(item.id)}
                  >
                    <Button danger icon={<DeleteOutlined />} size="small">
                      删除
                    </Button>
                  </Popconfirm>,
                ]}
              >
                <List.Item.Meta
                  title={
                    <Space>
                      <span>{item.name}</span>
                      <Tag color={item.status === 'online' ? 'green' : 'red'}>
                        {item.status === 'online' ? '在线' : '离线'}
                      </Tag>
                      {item.connectionType && (
                        <Tag color={item.connectionType === 'ngrok' ? 'blue' : 'default'}>
                          {item.connectionType === 'ngrok' ? 'Ngrok' : '直连'}
                        </Tag>
                      )}
                    </Space>
                  }
                  description={
                    <div>
                      <div>地址: {item.url}</div>
                      {item.ip && <div>IP: {item.ip}</div>}
                      {item.platform?.system && <div>系统: {item.platform.system}</div>}
                      {item.lastSeen && (
                        <div style={{ fontSize: '12px', color: '#999', marginTop: 4 }}>
                          最后活跃: {new Date(item.lastSeen).toLocaleString('zh-CN')}
                        </div>
                      )}
                    </div>
                  }
                />
              </List.Item>
            )}
          />
        </Card>
      </Content>
    </Layout>
  );
}
