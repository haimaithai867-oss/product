import { QuestionCircleOutlined } from '@ant-design/icons';
import { useMutation } from '@tanstack/react-query';
import { useSessionStorageState } from 'ahooks';
import type { FormProps } from 'antd';
import { Button, Card, Form, Popover } from 'antd';
import _ from 'lodash';
import { pick } from 'lodash/fp';
import { useContext } from 'react';
import { useNavigate, useParams, useRevalidator, useRouteLoaderData } from 'react-router';
import { styled } from 'styled-components';

import { FancyGroup } from '@/components/FancyGroup';
import { add } from '@/components/FancyInput';
import type { FancyInputParams } from '@/components/FancyInput/types';
import { message, modal } from '@/components/StaticAnt';

import demoConversation from '../../assets/demo-conversation@2x.png';
import { ToolConfigUpload } from '../../components/ToolConfigUpload';
import FancyQuestionEditor from '@/apps/operator/components/CustomFancy/QuestionEditor';
import type { OperatorTaskDetail, OperatorTaskUpdatePayload, TaskToolConfig } from '../../services/task';
import { TaskStatus, createLabelTask, updateLabelTask } from '../../services/task';
import TaskFormContext from './context';
import { filterInvalidConditions, validateOptions } from './utils';

add('question-editor', FancyQuestionEditor);

const StyledForm = styled(Form)`
  .ant-form-item {
    /* margin-bottom: 0.5rem; */

    &:last-child {
      margin-bottom: 0;
    }
  }

  .ant-collapse-header {
    align-items: center !important;
    width: 9rem;
    padding-left: 0 !important;
  }

  .ant-collapse-content-box {
    padding: 0 !important;
  }

  .ant-collapse-expand-icon {
    padding-inline-start: 0 !important;
  }

  .ant-collapse-arrow {
    font-size: 1rem !important;
  }
`;

const conversationFormTemplate: FancyInputParams[] = [
  {
    type: 'question-editor',
    field: 'questions',
    key: 'questions',
  },
];

interface PartialProps {
  onStepChange: (step: number) => void;
}

export default function TaskTool({ onStepChange }: PartialProps) {
  const { toolForm } = useContext(TaskFormContext);
  const navigate = useNavigate();
  const routeParams = useParams();
  const revalidator = useRevalidator();
  const create = useMutation({
    mutationFn: createLabelTask,
  });
  const update = useMutation({
    mutationFn: updateLabelTask,
  });
  const [preStepTaskCache] = useSessionStorageState<OperatorTaskDetail>('label_task_basic_cache');
  const [toolFromCache, setToolCache] = useSessionStorageState<TaskToolConfig>('label_task_tool_cache');
  const taskInfo = useRouteLoaderData('labelTask') as OperatorTaskDetail;
  const toolsDisabled = Boolean(routeParams.id) && taskInfo?.status !== TaskStatus.Created;

  const handleOnFinish: FormProps['onFinish'] = () => {
    toolForm.validateFields().then(async (_values: TaskToolConfig) => {
      if (
        _.isEmpty(_values.message?.questions) &&
        _.isEmpty(_values.conversation?.questions) &&
        _.isEmpty(_values.question?.questions) &&
        !_values.message?.is_sortable
      ) {
        message.error('请至少配置一种标注工具');
        return;
      }

      if (!validateOptions(_values)) {
        message.error('请检查选择题设置，每个选择题至少配置一个选项');
        return;
      }

      let createdResponse: { task_id: string } | null = null;
      try {
        if (!routeParams.id) {
          createdResponse = await create.mutateAsync({
            ...preStepTaskCache,
            tool_config: _values,
          } as any);
        } else {
          let payload = {
            ...taskInfo,
            ...preStepTaskCache,
            tool_config: _values,
          };

          if (toolsDisabled) {
            payload = pick(['task_id', 'description', 'title'])(payload) as OperatorTaskDetail;
          } else {
            payload = pick(['task_id', 'description', 'title', 'tool_config'])(payload) as OperatorTaskDetail;
          }
          await update.mutateAsync(payload as unknown as OperatorTaskUpdatePayload);
        }
      } catch (err) {
        return;
      }

      const modalInstance = modal.success({
        content: routeParams.id ? '任务已保存' : '任务已创建',
        width: 160,
        footer: null,
      });

      setTimeout(() => {
        modalInstance.destroy();
        revalidator.revalidate();
        navigate(`/task/${routeParams.id || createdResponse!.task_id}`);
      }, 1000);
    });
  };

  const handleImport = (values: TaskToolConfig) => {
    // 删除无效的条件
    const toolConfig = filterInvalidConditions(values);

    toolForm.setFieldsValue(toolConfig);
    setToolCache(toolConfig);
  };

  return (
    <div>
      <StyledForm
        className="w-[614px] mt-8 mx-auto"
        form={toolForm}
        colon={false}
        requiredMark={false}
        onFinish={handleOnFinish}
        onValuesChange={() => {
          setTimeout(() => {
            setToolCache(toolForm.getFieldsValue() as TaskToolConfig);
          }, 0);
        }}
        initialValues={
          toolFromCache ||
          taskInfo?.tool_config || {
            conversation: {
              questions: [],
            },
            question: {
              questions: [],
            },
            message: {
              questions: [],
              is_sortable: false,
              is_sn_unique: false,
            },
            plugins: {
              content: {
                translator_enabled: false,
                google_translator_enabled: false,
                grammar_checking_enabled: false,
              },
              conversation: {
                translator_enabled: false,
                google_translator_enabled: false,
                grammar_checking_enabled: false,
                message_send_diff: false,
              },
            },
            layout: {
              grid: 1,
            },
          }
        }
      >
        <div className="flex items-center mb-4 w-full justify-between">
          <h3 className="mb-0">标注配置</h3>
          <ToolConfigUpload onFinish={handleImport}>
            <Button className="!py-0 !px-0" type="link" disabled={toolsDisabled}>
              上传 JSON 配置
            </Button>
          </ToolConfigUpload>
        </div>
        <Card className="mb-4">
          <h4 className="mb-4">
            针对整段内容/对话
            <Popover placement="bottom" content={<img width={752} src={demoConversation} />}>
              <QuestionCircleOutlined className="ml-2 text-[var(--color-text-tertiary)] cursor-help" />
            </Popover>
          </h4>
          <FancyGroup disabled={toolsDisabled} group={conversationFormTemplate} name="conversation" />
        </Card>
        <Form.Item>
          <Button
            type="primary"
            className="mr-4"
            onClick={toolForm.submit}
            loading={create.isPending || update.isPending}
          >
            {!routeParams.id ? '立即创建' : '保存'}
          </Button>
          <Button type="default" onClick={() => onStepChange(0)}>
            上一步
          </Button>
        </Form.Item>
      </StyledForm>
    </div>
  );
}
