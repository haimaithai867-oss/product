import type { UploadProps } from 'antd';
import { Modal, Upload } from 'antd';
import React, { useState } from 'react';
import type { RcFile } from 'antd/es/upload';

import request from '@/api/request';
import { message } from '@/components/StaticAnt';

import { ReactComponent as UploadCloud } from '../../assets/upload-cloud.svg';

const { Dragger } = Upload;

export interface XlsxUploadProps {
  taskId: string;
  onFinish?: () => void;
  children: React.ReactNode;
}

/**
 * 上传语音评论 xlsx 数据（如「数据案例.xlsx」）。
 * 每行会被后端转换成一条待标注数据：音频播放器（链接列）、ASR 转写、评论链接。
 */
export default function XlsxUpload({ taskId, onFinish, children }: XlsxUploadProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const child = React.Children.only(
    React.cloneElement(children as React.ReactElement, {
      onClick: () => setOpen(true),
    }),
  );

  const handleBeforeUpload = (file: RcFile) => {
    if (!file.name.toLowerCase().endsWith('.xlsx')) {
      message.error('请上传 .xlsx 格式文件');
      return Upload.LIST_IGNORE;
    }
    if (file.size > 1024 * 1024 * 50) {
      message.error('文件大小不能超过 50M');
      return Upload.LIST_IGNORE;
    }
    return true;
  };

  const handleUpload: UploadProps['customRequest'] = async ({ file, onSuccess, onError }) => {
    setLoading(true);
    const formData = new FormData();
    formData.append('task_id', taskId);
    formData.append('file', file as RcFile);
    try {
      const res: any = await request.post('/v1/operator/task/label/data/upload_xlsx', formData);
      onSuccess?.(res);
      message.success(`上传成功，共导入 ${res?.count ?? 0} 条数据`);
      setOpen(false);
      onFinish?.();
    } catch (err: any) {
      onError?.(err);
      message.error(err?.message || '上传失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {child}
      <Modal
        open={open}
        title="上传 Excel 数据（语音评论 .xlsx）"
        onCancel={() => setOpen(false)}
        footer={null}
        maskClosable={false}
        destroyOnClose
      >
        <div className="py-4">
          <Dragger
            accept=".xlsx"
            multiple={false}
            showUploadList={false}
            disabled={loading}
            beforeUpload={handleBeforeUpload}
            customRequest={handleUpload}
          >
            <p className="flex justify-center">
              <UploadCloud />
            </p>
            <p className="ant-upload-text">{loading ? '上传中…' : '点击或拖拽 .xlsx 文件到此处上传'}</p>
            <p className="ant-upload-hint text-[var(--color-text-secondary)] px-4">
              每行转换为一条待标注数据，自动展示：音频播放器（「链接」列）、语音转写（voice_asr_text）、评论原链接。
              原始所有列会被保留，导出时随标注结果一并带出。
            </p>
          </Dragger>
        </div>
      </Modal>
    </>
  );
}
