import { Tag, Typography } from 'antd';
import { clsx } from 'clsx';
import type { PropsWithChildren } from 'react';
import React from 'react';

import type { ITaskItem } from '@/apps/supplier/services/task';
import { ETaskStatus } from '@/apps/supplier/services/task';

import style from './index.module.css';
import { FormattedMessage } from 'react-intl';

const { Text, Paragraph } = Typography;

interface IProps extends Omit<ITaskItem, 'task_id'> {
  onClick?: () => void;
}

const Card: React.FC<PropsWithChildren<IProps>> = ({
  title,
  status,
  description,
  remain_count,
  completed_count,
  discarded_count,
  passed_count,
  distribute_label_count,
  onClick,
}) => {
  // 任务是否（全局）结束
  const isDone = status === ETaskStatus.done;
  // 该标注员可标注的题量上限（即“下发题数”，0=全部）
  const poolTotal = (completed_count || 0) + (remain_count || 0);
  const totalForUser =
    distribute_label_count && distribute_label_count > 0 ? Math.min(distribute_label_count, poolTotal) : poolTotal;
  // 该标注员是否已完成自己的下发题量
  const isUserFinished = totalForUser > 0 && completed_count >= totalForUser;
  const inProgress = !isUserFinished && !isDone && completed_count > 0;

  // 质检结果：通过 / 未通过(被打回) / 待检验(已完成但尚未质检)
  const passed = passed_count || 0;
  const failed = discarded_count || 0;
  const pending = Math.max(0, (completed_count || 0) - passed);
  // 已提交的题都已被质检（通过或打回）→ 检验完成
  const inspectDone = passed + failed > 0 && pending === 0;

  return (
    <div
      data-wiz="task-card"
      data-wiz-task-title={title}
      className={clsx(style.card, 'relative rounded-lg h-48 p-px box-border', { 'pointer-events-none': isDone })}
      onClick={onClick}
    >
      <div className="h-full w-full bg-white rounded-[7px] box-border p-5">
        <div className="flex items-center">
          <Text
            className={clsx('font-bold mb-2 text-base', isDone ? 'text-secondary' : 'group-hover:text-primary')}
            ellipsis={{ tooltip: true }}
          >
            {title}
          </Text>
          {isDone ? (
            <span className="ml-2">
              <Tag bordered={false} color="error">
                <FormattedMessage id="task.card.end" />
              </Tag>
            </span>
          ) : (
            isUserFinished && (
              <span className="ml-2">
                <Tag bordered={false} color="success">
                  <FormattedMessage id="task.card.completed" />
                </Tag>
              </span>
            )
          )}
          {inspectDone && (
            <span className="ml-2">
              <Tag bordered={false} color="blue">
                <FormattedMessage id="task.card.inspectDone" />
              </Tag>
            </span>
          )}
        </div>
        <Paragraph className={clsx(isDone && 'text-secondary')} ellipsis={{ tooltip: true, rows: 2 }}>
          {description}
        </Paragraph>
        <div className="absolute bottom-3 px-5 left-0 w-full">
          <div className={clsx('flex justify-between', (isUserFinished || isDone) && 'text-secondary')}>
            <span>
              <FormattedMessage id="task.card.total" values={{ count: totalForUser }} />
            </span>
            <span>
              <FormattedMessage
                id="task.card.finish"
                values={{
                  count: <span className={clsx(inProgress && 'text-primary')}>{completed_count}</span>,
                }}
              />
            </span>
          </div>
          <div className="flex items-center gap-x-3 mt-1 text-xs text-secondary">
            <span>
              <FormattedMessage id="task.card.qc" />：
            </span>
            <span className="text-success">
              <FormattedMessage id="task.card.passed" values={{ count: passed }} />
            </span>
            <span className="text-error">
              <FormattedMessage id="task.card.failed" values={{ count: failed }} />
            </span>
            <span>
              <FormattedMessage id="task.card.pending" values={{ count: pending }} />
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Card;
