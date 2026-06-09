import time
from typing import Annotated
from uuid import UUID

from beanie import Document, Indexed
from pydantic import BaseModel, Field

from app import schemas


# 数据提交记录
class Record(Document):
    # 数据id
    data_id: Annotated[UUID, Indexed()]

    # 流程索引
    flow_index: int = 1

    # 任务id
    task_id: Annotated[UUID, Indexed()]

    # 问卷id
    questionnaire_id: UUID

    # 创建人id
    creator_id: Annotated[str, Indexed()]

    # 创建时间
    create_time: int

    # 提交时间
    submit_time: int | None = Field(default=None)

    # 评价
    evaluation: schemas.evaluation.Evaluation | None = Field(default=None)

    # 提交的结果状态
    status: schemas.record.RecordStatus = schemas.record.RecordStatus.COMPLETED

    # 质检是否通过：False=待检验（未被质检员标记通过），True=质检通过；
    # 被打回(status=DISCARDED)即为未通过。
    inspect_passed: bool = False

    # 验收是否通过：False=待验收（管理员未验收通过），True=验收通过（可产出）。
    # 仅对质检通过(inspect_passed=True)的数据有意义。
    accept_passed: bool = False

    # 是否被抽样送入质检环节（送审比例）。默认 True 兼容历史数据；
    # 新数据在标注提交时按任务 sample_ratio 抽样决定。
    in_inspect: bool = True

    # 是否被抽样送入验收环节（送审比例）。默认 True 兼容历史数据；
    # 新数据在质检通过时按任务 sample_ratio 抽样决定（标注提交时置为 False）。
    in_accept: bool = True

    class Settings:
        use_revision = True


class RecordCreate(BaseModel):
    data_id: UUID
    flow_index: int = 1
    task_id: UUID
    questionnaire_id: UUID
    creator_id: str
    create_time: int = Field(default_factory=lambda: int(time.time()))
    submit_time: int | None = Field(default=None)
    evaluation: schemas.evaluation.Evaluation | None = Field(default=None)
    status: schemas.record.RecordStatus = schemas.record.RecordStatus.PROCESSING


class RecordUpdate(BaseModel):
    submit_time: int | None = Field(default=None)
    evaluation: schemas.evaluation.Evaluation | None = Field(default=None)
    status: schemas.record.RecordStatus | None = Field(default=None)
    inspect_passed: bool | None = Field(default=None)
    accept_passed: bool | None = Field(default=None)
    in_inspect: bool | None = Field(default=None)
    in_accept: bool | None = Field(default=None)
