import { useQuery } from '@tanstack/react-query';
import { Table, Tag } from 'antd';
import { useNavigate } from 'react-router-dom';

import { ETaskStatus, getInspectTaskList, type IInspectTaskItem } from '../../services/task';

const statusMap: Record<string, { text: string; color: string }> = {
  open: { text: '进行中', color: 'processing' },
  done: { text: '已完成', color: 'success' },
  created: { text: '待开始', color: 'default' },
};

export default function InspectList() {
  const navigate = useNavigate();
  const { data, isLoading } = useQuery({
    queryKey: ['inspect-task-list'],
    queryFn: () => getInspectTaskList({ page: 1, page_size: 200 }),
  });

  // 质检只针对进行中/已完成的任务
  const list = (data?.list || []).filter((t) => t.status !== ETaskStatus.created);

  return (
    <div className="p-8 min-h-screen bg-white">
      <h2 className="text-lg font-semibold mb-4">质检任务</h2>
      <Table<IInspectTaskItem>
        rowKey="task_id"
        loading={isLoading}
        dataSource={list}
        pagination={false}
        columns={[
          { title: '任务名称', dataIndex: 'title', ellipsis: true },
          { title: '任务描述', dataIndex: 'description', ellipsis: true },
          {
            title: '状态',
            dataIndex: 'status',
            width: 110,
            render: (s: string) => <Tag color={statusMap[s]?.color}>{statusMap[s]?.text || s}</Tag>,
          },
          {
            title: '完成进度',
            width: 140,
            render: (_: unknown, r: IInspectTaskItem) => `${r.completed_count} / ${r.total_count}`,
          },
          {
            title: '操作',
            width: 100,
            render: (_: unknown, r: IInspectTaskItem) => (
              <a className="text-primary" onClick={() => navigate(`/inspect/${r.task_id}`)}>
                质检
              </a>
            ),
          },
        ]}
      />
    </div>
  );
}
