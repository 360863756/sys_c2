'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  Layout,
  Card,
  Tabs,
  Descriptions,
  Input,
  Button,
  Table,
  Space,
  Modal,
  Form,
  message,
  Popconfirm,
  Tag,
  Typography,
  Spin,
} from 'antd';
import {
  ArrowLeftOutlined,
  ReloadOutlined,
  FolderOutlined,
  FileOutlined,
  EditOutlined,
  DeleteOutlined,
  FolderAddOutlined,
} from '@ant-design/icons';
import axios from 'axios';
import styles from './page.module.css';
import XTerminal from '@/app/components/XTerminal';

const { Header, Content } = Layout;
const { TextArea } = Input;
const { Text } = Typography;

interface Client {
  id: string;
  name: string;
  url: string;
  ip?: string;
  connectionType: string;
  status: 'online' | 'offline';
  platform?: any;
  info?: any;
}

interface FileItem {
  name: string;
  path: string;
  type: 'file' | 'directory';
  size?: number;
}

export default function ClientDetailPage() {
  const params = useParams();
  const router = useRouter();
  const clientId = params.id as string;

  const [client, setClient] = useState<Client | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentPath, setCurrentPath] = useState('.');
  const [fileList, setFileList] = useState<FileItem[]>([]);
  const [command, setCommand] = useState('');
  const [commandHistory, setCommandHistory] = useState<any[]>([]);
  const [commandLoading, setCommandLoading] = useState(false);
  const [fileModalVisible, setFileModalVisible] = useState(false);
  const [fileModalMode, setFileModalMode] = useState<'create' | 'edit'>('create');
  const [selectedFile, setSelectedFile] = useState<FileItem | null>(null);
  const [fileForm] = Form.useForm();

  useEffect(() => {
    loadClientInfo();
    loadDirectory(currentPath);
  }, [clientId]);

  const loadClientInfo = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`/api/clients/${clientId}`);
      if (response.data.success) {
        setClient(response.data.client);
      }
    } catch (error: any) {
      message.error('获取客户端信息失败: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const loadDirectory = async (path: string) => {
    try {
      setLoading(true);
      const response = await axios.post(`/api/clients/${clientId}/proxy/file/list`, { path });
      if (response.data.success) {
        setFileList(response.data.items);
        setCurrentPath(response.data.path);
      } else {
        // 显示详细错误信息
        const errorMsg = response.data.error || '加载目录失败';
        const suggestion = response.data.suggestion || '';
        message.error(
          <div>
            <div>{errorMsg}</div>
            {suggestion && <div style={{ fontSize: '12px', marginTop: '4px', color: '#999' }}>{suggestion}</div>}
          </div>,
          5
        );
        // 如果客户端离线，刷新客户端信息
        if (response.data.details?.status === 'offline' || response.status === 503) {
          loadClientInfo();
        }
      }
    } catch (error: any) {
      const errorMsg = error.response?.data?.error || error.message || '加载目录失败';
      const suggestion = error.response?.data?.suggestion || '';
      const details = error.response?.data?.details;
      
      message.error(
        <div>
          <div>{errorMsg}</div>
          {suggestion && <div style={{ fontSize: '12px', marginTop: '4px', color: '#999' }}>{suggestion}</div>}
          {details?.status === 'offline' && (
            <div style={{ fontSize: '12px', marginTop: '4px', color: '#ff4d4f' }}>
              客户端当前离线，最后活跃时间: {details.lastSeen ? new Date(details.lastSeen).toLocaleString() : '未知'}
            </div>
          )}
        </div>,
        6
      );
      
      // 如果客户端离线，刷新客户端信息
      if (error.response?.status === 503 || details?.status === 'offline') {
        loadClientInfo();
      }
    } finally {
      setLoading(false);
    }
  };

  const handleExecuteCommand = async () => {
    if (!command.trim()) return;
    try {
      setCommandLoading(true);
      const response = await axios.post(`/api/clients/${clientId}/proxy/terminal/execute`, {
        command,
        cwd: currentPath,
        timeout: 30,
      });
      setCommandHistory([...commandHistory, response.data]);
      setCommand('');
      message.success('命令执行完成');
    } catch (error: any) {
      message.error('执行命令失败: ' + error.message);
    } finally {
      setCommandLoading(false);
    }
  };

  const handleXTermCommand = async (command: string, cwd: string) => {
    try {
      const response = await axios.post(`/api/clients/${clientId}/proxy/terminal/execute`, {
        command,
        cwd: cwd || currentPath,
        timeout: 30,
      });
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.error || error.message || '命令执行失败');
    }
  };

  const handleFileClick = async (file: FileItem) => {
    if (file.type === 'directory') {
      loadDirectory(file.path);
    } else {
      try {
        const response = await axios.post(`/api/clients/${clientId}/proxy/file/read`, {
          path: file.path,
        });
        fileForm.setFieldsValue({
          path: response.data.path,
          content: response.data.content,
        });
        setSelectedFile(file);
        setFileModalMode('edit');
        setFileModalVisible(true);
      } catch (error: any) {
        message.error('读取文件失败: ' + error.message);
      }
    }
  };

  const handleCreateFile = () => {
    fileForm.resetFields();
    fileForm.setFieldsValue({ path: currentPath + '/' });
    setSelectedFile(null);
    setFileModalMode('create');
    setFileModalVisible(true);
  };

  const handleSaveFile = async (values: any) => {
    try {
      await axios.post(`/api/clients/${clientId}/proxy/file/write`, {
        path: values.path,
        content: values.content || '',
        mode: 'w',
      });
      message.success('文件保存成功');
      setFileModalVisible(false);
      loadDirectory(currentPath);
    } catch (error: any) {
      message.error('保存文件失败: ' + error.message);
    }
  };

  const handleDeleteFile = async (file: FileItem) => {
    try {
      await axios.delete(`/api/clients/${clientId}/proxy/file/delete?path=${encodeURIComponent(file.path)}`);
      message.success('删除成功');
      loadDirectory(currentPath);
    } catch (error: any) {
      message.error('删除失败: ' + error.message);
    }
  };

  const fileColumns = [
    {
      title: '名称',
      dataIndex: 'name',
      key: 'name',
      render: (text: string, record: FileItem) => (
        <Space>
          {record.type === 'directory' ? <FolderOutlined /> : <FileOutlined />}
          <a onClick={() => handleFileClick(record)}>{text}</a>
        </Space>
      ),
    },
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      render: (type: string) => (
        <Tag color={type === 'directory' ? 'blue' : 'default'}>
          {type === 'directory' ? '目录' : '文件'}
        </Tag>
      ),
    },
    {
      title: '大小',
      dataIndex: 'size',
      key: 'size',
      render: (size: number | undefined) => (size ? `${(size / 1024).toFixed(2)} KB` : '-'),
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: FileItem) => (
        <Space>
          {record.type === 'file' && (
            <Button
              size="small"
              icon={<EditOutlined />}
              onClick={() => handleFileClick(record)}
            >
              编辑
            </Button>
          )}
          <Popconfirm
            title={`确定要删除${record.type === 'directory' ? '目录' : '文件'}吗？`}
            onConfirm={() => handleDeleteFile(record)}
          >
            <Button danger size="small" icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  if (!client) {
    return null;
  }

  return (
    <Layout className={styles.layout}>
      <Header className={styles.header}>
        <Space>
          <Button icon={<ArrowLeftOutlined />} onClick={() => router.push('/')}>
            返回
          </Button>
          <span className={styles.clientName}>{client.name}</span>
        </Space>
        <Button icon={<ReloadOutlined />} onClick={loadClientInfo}>
          刷新
        </Button>
      </Header>
      <Content className={styles.content}>
        <Spin spinning={loading}>
          <Tabs
            items={[
              {
                key: 'info',
                label: '客户端信息',
                children: (
                  <Card>
                    <Descriptions title="客户端详情" bordered column={2}>
                      <Descriptions.Item label="客户端名称">{client.name}</Descriptions.Item>
                      <Descriptions.Item label="状态">
                        <Tag color={client.status === 'online' ? 'green' : 'red'}>
                          {client.status === 'online' ? '在线' : '离线'}
                        </Tag>
                      </Descriptions.Item>
                      <Descriptions.Item label="连接方式">
                        <Tag color={client.connectionType === 'ngrok' ? 'blue' : 'default'}>
                          {client.connectionType === 'ngrok' ? 'Ngrok' : '直连'}
                        </Tag>
                      </Descriptions.Item>
                      <Descriptions.Item label="地址">{client.url}</Descriptions.Item>
                      {client.ip && (
                        <Descriptions.Item label="IP地址">{client.ip}</Descriptions.Item>
                      )}
                      {client.platform && (
                        <>
                          <Descriptions.Item label="操作系统">
                            {client.platform.system || '-'}
                          </Descriptions.Item>
                          <Descriptions.Item label="系统版本">
                            {client.platform.release || '-'}
                          </Descriptions.Item>
                          <Descriptions.Item label="架构">
                            {client.platform.machine || '-'}
                          </Descriptions.Item>
                        </>
                      )}
                      {client.info?.platform && (
                        <>
                          <Descriptions.Item label="操作系统（详细信息）">
                            {client.info.platform.system || '-'}
                          </Descriptions.Item>
                          <Descriptions.Item label="系统版本（详细信息）">
                            {client.info.platform.release || '-'}
                          </Descriptions.Item>
                          <Descriptions.Item label="架构（详细信息）">
                            {client.info.platform.machine || '-'}
                          </Descriptions.Item>
                        </>
                      )}
                    </Descriptions>
                  </Card>
                ),
              },
              {
                key: 'terminal',
                label: '命令行',
                children: (
                  <Card>
                    {client && (
                      <XTerminal
                        clientId={clientId}
                        clientUrl={client.url}
                        onExecuteCommand={handleXTermCommand}
                      />
                    )}
                  </Card>
                ),
              },
              {
                key: 'files',
                label: '文件管理',
                children: (
                  <Card>
                    <Space direction="vertical" style={{ width: '100%' }}>
                      <Space>
                        <Button icon={<FolderAddOutlined />} onClick={handleCreateFile}>
                          新建文件
                        </Button>
                        <Button icon={<ReloadOutlined />} onClick={() => loadDirectory(currentPath)}>
                          刷新
                        </Button>
                        <Text>当前路径: {currentPath}</Text>
                      </Space>
                      <Table
                        columns={fileColumns}
                        dataSource={fileList}
                        rowKey="path"
                        pagination={false}
                      />
                    </Space>
                  </Card>
                ),
              },
            ]}
          />
        </Spin>
      </Content>

      <Modal
        title={fileModalMode === 'create' ? '创建文件' : '编辑文件'}
        open={fileModalVisible}
        onCancel={() => setFileModalVisible(false)}
        onOk={() => fileForm.submit()}
        width={800}
      >
        <Form form={fileForm} onFinish={handleSaveFile} layout="vertical">
          <Form.Item
            name="path"
            label="文件路径"
            rules={[{ required: true, message: '请输入文件路径' }]}
          >
            <Input placeholder="/path/to/file.txt" />
          </Form.Item>
          <Form.Item name="content" label="文件内容">
            <TextArea rows={15} placeholder="输入文件内容..." />
          </Form.Item>
        </Form>
      </Modal>
    </Layout>
  );
}
