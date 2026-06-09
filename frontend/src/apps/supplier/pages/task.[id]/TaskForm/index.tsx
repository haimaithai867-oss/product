import type { HTMLAttributes, PropsWithChildren } from 'react';
import React, { useEffect, useState } from 'react';
import type { ProFormInstance } from '@ant-design/pro-components';
import { ModalForm, ProForm, ProFormCheckbox, ProFormRadio } from '@ant-design/pro-components';
import { Button, ConfigProvider, Form, Popconfirm, Tag, Tooltip } from 'antd';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { clsx } from 'clsx';
import { useNavigate } from 'react-router-dom';

import AuditInfo from '@/apps/supplier/pages/task.[id]/AuditInfo';
import CheckTaskType from '@/apps/supplier/pages/task.[id]/CheckTaskType';
import { message } from '@/components/StaticAnt';
import ChatBox from '@/apps/supplier/pages/task.[id]/ChatBox';
import Answer from '@/apps/supplier/pages/task.[id]/Answer';
import Countdown from '@/apps/supplier/pages/task.[id]/Countdown';
import type { IAnswer, ILabelData, ITaskRes } from '@/apps/supplier/services/task';
import {
  EMessageType,
  submitLabelData,
  rejectLabelTask,
  passLabelTask,
  cancelPassLabelTask,
  acceptPassLabelTask,
  acceptCancelLabelTask,
  returnInspectLabelTask,
  getLabelDataId,
  ELabelStatus,
} from '@/apps/supplier/services/task';
import { questionKey } from '@/apps/supplier/constant/query-key-factories';
import { useTaskParams } from '@/apps/supplier/hooks/useTaskParams';
import { ERouterTaskType } from '@/apps/supplier/constant/task';

import { DatasetsDetailContext, useDatasetsContext } from '../context';
import { ExclamationCircleOutlined } from '@ant-design/icons';
import { FormattedMessage, useIntl } from 'react-intl';
import { useLocalStorageState } from 'ahooks';
import Help from '@/components/Help';

const statusMap = {
  [ELabelStatus.pending]: '待标注',
  [ELabelStatus.processing]: '标注中',
  [ELabelStatus.completed]: '已完成',
  [ELabelStatus.discarded]: '标注完成(未达标)',
};

// 质检（通过/打回）后自动切换到下一题，并刷新质检统计
function useReviewAdvance(questionDetail: ILabelData) {
  const { taskId, urlState, setUrlState, flow_index } = useTaskParams();
  const queryClient = useQueryClient();

  return async () => {
    // 刷新「标注员列表」里的已质检/待质检统计
    queryClient.invalidateQueries({ queryKey: ['inspect-task-users'] });
    try {
      const d = await getLabelDataId({
        task_id: taskId!,
        flow_index,
        user_id: urlState.user_id,
        data_id: questionDetail.data_id,
        record_status: urlState.record_status,
        inlet: urlState.inlet,
        pos_locate: 'next',
      } as any);
      if (d?.data_id) {
        setUrlState({ data_id: d.data_id });
      } else {
        // 已是最后一题，停留在当前题，刷新其质检状态（如「通过」按钮变「撤销通过」）
        queryClient.invalidateQueries({ queryKey: questionKey.all });
        message.success('已是最后一题');
      }
    } catch {
      queryClient.invalidateQueries({ queryKey: questionKey.all });
      message.success('已是最后一题');
    }
  };
}

// 验收打回（退回质检）—— 管理员数据验收环节
function ReturnInspect({ questionDetail }: { questionDetail: ILabelData }) {
  const { taskId } = useTaskParams();
  const goNext = useReviewAdvance(questionDetail);

  const onReturn = async () => {
    await returnInspectLabelTask({
      task_id: taskId!,
      user_id: [questionDetail.label_user!.user_id!],
      data_id: questionDetail.data_id!,
    });
    message.success('已退回质检');
    await goNext();
  };

  return (
    <ConfigProvider componentDisabled={false}>
      <Popconfirm
        title="确认退回质检？"
        description="该数据将退回质检环节重新质检（不合格数据打回上一环节）"
        okText="确认"
        cancelText="取消"
        onConfirm={onReturn}
      >
        <Button size="small" type="primary" disabled={false}>
          退回质检
        </Button>
      </Popconfirm>
    </ConfigProvider>
  );
}

// 打回重做（质检员打回到标注环节）
function ReAudit({ questionDetail }: { questionDetail: ILabelData }) {
  const [form] = Form.useForm<{ is_data_recreate: boolean }>();
  const { taskId } = useTaskParams();
  const goNext = useReviewAdvance(questionDetail);

  const onFinish = async (values: { is_data_recreate: boolean }) => {
    await rejectLabelTask({
      task_id: taskId!,
      user_id: [questionDetail.label_user!.user_id!],
      data_id: questionDetail.data_id!,
      is_data_recreate: values.is_data_recreate,
    });
    message.success('提交成功');
    await goNext();
    return true;
  };
  return (
    <ModalForm<{
      is_data_recreate: boolean;
    }>
      disabled={false}
      form={form} // 确保使用自己的 form 实例
      title={
        <>
          <ExclamationCircleOutlined className="text-warning mr-2" />
          打回重做
        </>
      }
      trigger={
        <Button size="small" type="primary" disabled={false}>
          打回重做
        </Button>
      }
      width={500}
      autoFocusFirstInput
      modalProps={{
        centered: true,
        destroyOnClose: true,
        onCancel: () => console.log('run'),
      }}
      onFinish={onFinish}
    >
      <div className="my-4">是否确定打回？打回后本题将被标为未达标</div>
      <ProFormRadio.Group
        rules={[{ required: true, message: '请选择打回设置' }]}
        name="is_data_recreate"
        label="打回设置"
        options={[
          { label: '仅打回', value: false },
          { label: '打回（原题回到题库，并给本人补发一道未做过的新题）', value: true },
        ]}
      />
    </ModalForm>
  );
}

// 通过（质检员=质检通过 / 管理员=验收通过），支持撤销
function PassAudit({ questionDetail }: { questionDetail: ILabelData }) {
  const { taskId, urlState } = useTaskParams();
  const goNext = useReviewAdvance(questionDetail);
  const queryClient = useQueryClient();
  const isOperator = urlState.inlet === 'operator';
  const isPassed = isOperator ? !!questionDetail.accept_passed : !!questionDetail.inspect_passed;

  // 文案随入口区分质检/验收
  const txt = isOperator
    ? { pass: '验收通过', cancel: '撤销验收', confirmPass: '确认验收通过该题？', confirmCancel: '确认撤销验收通过？', okMsg: '已标记验收通过', cancelMsg: '已撤销验收通过' }
    : { pass: '通过', cancel: '撤销通过', confirmPass: '确认该题质检通过？', confirmCancel: '确认撤销该题质检通过？', okMsg: '已标记质检通过', cancelMsg: '已撤销质检通过' };

  const onPass = async () => {
    const fn = isOperator ? acceptPassLabelTask : passLabelTask;
    await fn({
      task_id: taskId!,
      user_id: [questionDetail.label_user!.user_id!],
      data_id: questionDetail.data_id!,
    });
    message.success(txt.okMsg);
    await goNext();
  };

  const onCancelPass = async () => {
    const fn = isOperator ? acceptCancelLabelTask : cancelPassLabelTask;
    await fn({
      task_id: taskId!,
      user_id: [questionDetail.label_user!.user_id!],
      data_id: questionDetail.data_id!,
    });
    message.success(txt.cancelMsg);
    // 撤销后停留在当前题，刷新状态与统计
    queryClient.invalidateQueries({ queryKey: questionKey.all });
    queryClient.invalidateQueries({ queryKey: ['inspect-task-users'] });
    queryClient.invalidateQueries({ queryKey: ['inspect-serial'] });
  };

  // ProForm 在 review 模式下把 componentDisabled 注入到 context，会波及 Popconfirm 内部的
  // 确认/取消按钮（即便走 portal，React context 仍会继承），这里显式重置为 false。
  if (isPassed) {
    return (
      <ConfigProvider componentDisabled={false}>
        <Popconfirm title={txt.confirmCancel} okText="确认" cancelText="取消" onConfirm={onCancelPass}>
          <Button size="small" disabled={false} className="mr-2">
            {txt.cancel}
          </Button>
        </Popconfirm>
      </ConfigProvider>
    );
  }

  return (
    <ConfigProvider componentDisabled={false}>
      <Popconfirm title={txt.confirmPass} okText="确认" cancelText="取消" onConfirm={onPass}>
        <Button size="small" type="primary" disabled={false} className="mr-2">
          {txt.pass}
        </Button>
      </Popconfirm>
    </ConfigProvider>
  );
}

interface IProps extends HTMLAttributes<HTMLDivElement> {
  formRef: React.MutableRefObject<ProFormInstance | undefined>;
  loading?: boolean;
  questionDetail?: ILabelData;
  taskDetail?: ITaskRes;
  showModalInfo?: (content: string) => void;
  skipQuestionHandle?: (isQuit?: boolean) => void;
  onChangeTheQuestion?: (t: string) => void;
}

const TaskForm: React.FC<PropsWithChildren<IProps>> = ({
  formRef,
  loading,
  taskDetail,
  questionDetail,
  showModalInfo,
  skipQuestionHandle,
  onChangeTheQuestion,
}) => {
  const { formatMessage } = useIntl();
  const parentContext = useDatasetsContext();

  const navigate = useNavigate();

  const { taskId, urlState, setUrlState } = useTaskParams();

  const [sortOptions, setSortOptions] = useState<any[]>([]);

  const { type } = useTaskParams();

  const [storageLabelData, setStorageLabelData] = useLocalStorageState<IAnswer | undefined>(
    'use-local-storage-label-data',
  );

  const { mutateAsync: submit, isPending: isLoading } = useMutation({
    mutationFn: submitLabelData,
    onSuccess: () => {
      onChangeTheQuestion?.('submit');
    },
    onError: () => {
      navigate(`/${type}`);
    },
  });

  // 获取所有机器人消息
  const getQuestionRobotMessages = () => {
    return questionDetail?.conversation?.filter((item) => item.message_type === EMessageType.receive);
  };

  // 设置的 Select disabled 值
  const setSortOptionsHandle = () => {
    const reply = taskDetail?.label_tool_config?.message;
    if (reply?.is_sortable && !reply?.is_sn_unique) {
      return;
    }
    const sortValues: any[] = [];
    getQuestionRobotMessages()?.forEach((item) => {
      const sort = formRef?.current?.getFieldValue(['message_evaluation', item.message_id, 'sort']);
      if (sort) {
        sortValues.push(sort);
      }
    });
    setSortOptions(
      sortOptions.map((item) => ({
        ...item,
        disabled: sortValues.includes(item.value),
      })),
    );
  };

  useEffect(() => {
    // 本地存储有值，则设置表单值 本地存储的值权重大于预加载的值
    if (storageLabelData) {
      formRef.current?.setFieldsValue(storageLabelData);
      return;
    }
    const isEvaluation = Object.values(questionDetail?.evaluation || {}).some((item) => !!item);
    const labelData = isEvaluation ? questionDetail?.evaluation : questionDetail?.reference_evaluation;
    if (labelData) {
      formRef.current?.setFieldsValue(labelData);
      return;
    }
  }, [questionDetail, formRef, type, storageLabelData]);

  const CountdownComponent = () => {
    return (
      <div className="flex items-center rounded-md mt-4">
        <div className="mr-4">
          <ProFormCheckbox noStyle name={['questionnaire_evaluation', 'is_invalid_questionnaire']}>
            <FormattedMessage id="task.detail.problematical" />
          </ProFormCheckbox>
        </div>
        {/* 答题倒计时功能已关闭，不再展示倒计时 */}
      </div>
    );
  };

  useEffect(() => {
    if (questionDetail) {
      const robotsLen = getQuestionRobotMessages()?.length;

      if (robotsLen) {
        setSortOptions(
          Array.from({ length: robotsLen }, (v, k) => ({
            value: k + 1,
            label: k + 1,
            disabled: false,
          })),
        );
      }
    }
  }, [questionDetail]);

  const onSubmit = async () => {
    const data = formRef?.current?.getFieldsValue() as IAnswer;
    if (data?.questionnaire_evaluation?.is_invalid_questionnaire) {
      await submit({
        questionnaire_evaluation: data?.questionnaire_evaluation,
        data_id: questionDetail?.data_id as string,
      });
      setStorageLabelData(undefined);
      return;
    }
    formRef?.current?.validateFields().then(
      () => {
        setStorageLabelData(undefined);
        submit({ ...data, data_id: questionDetail?.data_id as string });
      },
      () => {
        message.error(formatMessage({ id: 'task.detail.error.required' }));
      },
    );
  };

  const saveHandle = () => {
    const data = formRef?.current?.getFieldsValue() as IAnswer;
    setStorageLabelData(data);
    message.success(formatMessage({ id: 'common.save.success' }));
  };

  return (
    <DatasetsDetailContext.Provider value={{ sortOptions, setSortOptionsHandle, ...parentContext }}>
      <div className="relative">
        <ProForm
          disabled={[ERouterTaskType.reviewTask, ERouterTaskType.review].includes(type)}
          formRef={formRef}
          name="validateOnly"
          validateTrigger={false}
          autoFocusFirstInput={false}
          validateMessages={{
            required: '',
          }}
          submitter={{
            render: (_) => {
              return (
                <CheckTaskType types={[ERouterTaskType.task]}>
                  <div className="mt-6 mb-4">
                    <Button
                      // disabled={!disabled}
                      loading={isLoading}
                      className="btn-primary-disabled mr-4"
                      type="primary"
                      onClick={onSubmit}
                    >
                      <FormattedMessage id="task.detail.submit" />
                    </Button>
                    <Button
                      loading={loading}
                      className="mr-4"
                      onClick={() => {
                        setStorageLabelData(undefined);
                        skipQuestionHandle?.();
                      }}
                    >
                      <FormattedMessage id="task.detail.skip" />
                    </Button>
                    <Button loading={loading} type="text" onClick={() => saveHandle?.()}>
                      <FormattedMessage id="common.save" />
                      <Help className="">{formatMessage({ id: 'task.detail.save.desc' })}</Help>
                    </Button>
                    <Tooltip title={formatMessage({ id: 'task.detail.cancel.desc' })}>
                      <Button
                        className="mr-4"
                        type="text"
                        onClick={() => {
                          setStorageLabelData(undefined);
                          skipQuestionHandle?.(true);
                        }}
                      >
                        <FormattedMessage id="task.detail.cancel" />
                      </Button>
                    </Tooltip>
                  </div>
                </CheckTaskType>
              );
            },
          }}
          // onFinish={async (values: any) => {
          //   console.log(values);
          //   return;
          //   await submit(values as any);
          //   message.success('提交成功');
          //   return true;
          // }}
        >
          <div className="min-h-[100px] task-wrap">
            <ChatBox
              id="chat-box-wrap"
              prompt={questionDetail?.prompt}
              messages={questionDetail?.conversation || []}
              grid={taskDetail?.label_tool_config?.layout?.grid || 1}
              messageQuestion={taskDetail?.label_tool_config?.message}
              userQuestions={taskDetail?.label_tool_config?.question?.questions}
            />
            <CheckTaskType types={[ERouterTaskType.review, ERouterTaskType.reviewTask]}>
              {!!taskDetail?.label_tool_config?.conversation?.questions?.length && (
                <div className="mt-4 font-bold text-base mb-2">
                  <FormattedMessage id="task.detail.label.result" />
                </div>
              )}
            </CheckTaskType>
            <Answer
              name="conversation_evaluation"
              conversation={taskDetail?.label_tool_config?.conversation?.questions}
            />

            <div className="flex justify-between items-end">
              <CountdownComponent />
              <div className="flex items-center space-x-2">
                <CheckTaskType
                  types={[
                    ERouterTaskType.task,
                    ERouterTaskType.review,
                    ERouterTaskType.reviewTask,
                    ERouterTaskType.preview,
                  ]}
                >
                  <AuditInfo
                    dataId={questionDetail?.data_id}
                    label_user={questionDetail?.label_user}
                    questionnaire_id={questionDetail?.questionnaire_id}
                  />
                </CheckTaskType>
                {/* 运营端/质检员跳转过来时显示质检操作 */}
                {(urlState.inlet === 'operator' || urlState.inlet === 'inspector') && questionDetail && (
                  <CheckTaskType types={[ERouterTaskType.review, ERouterTaskType.reviewTask]}>
                    {questionDetail?.status && (
                      <Tag bordered={false} color="processing">
                        {statusMap[questionDetail?.status]}
                      </Tag>
                    )}
                    {/* 质检员：质检提交后锁定该标注员；管理员：验收提交后锁定该标注员 */}
                    {urlState.inlet === 'inspector' &&
                    taskDetail?.inspect_submitted_users?.includes(
                      questionDetail?.label_user?.user_id ?? '',
                    ) ? (
                      <Tag bordered={false} color="success">
                        质检数据已提交，不可修改
                      </Tag>
                    ) : urlState.inlet === 'operator' &&
                      taskDetail?.accept_submitted_users?.includes(
                        questionDetail?.label_user?.user_id ?? '',
                      ) ? (
                      <Tag bordered={false} color="success">
                        验收数据已提交，不可修改
                      </Tag>
                    ) : (
                      questionDetail?.status === ELabelStatus.completed && (
                        <>
                          <PassAudit questionDetail={questionDetail} />
                          {urlState.inlet === 'operator' ? (
                            <ReturnInspect questionDetail={questionDetail} />
                          ) : (
                            <ReAudit questionDetail={questionDetail} />
                          )}
                        </>
                      )
                    )}
                  </CheckTaskType>
                )}
              </div>
            </div>
          </div>
        </ProForm>
      </div>
    </DatasetsDetailContext.Provider>
  );
};

export default TaskForm;
