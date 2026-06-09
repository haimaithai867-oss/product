import time
from typing import Annotated
from uuid import UUID, uuid4

from beanie import Document, Indexed
from pydantic import BaseModel, Field

from app import schemas


class LabelTask(Document):
    """
    标注任务
    """

    # 任务id
    task_id: Annotated[UUID, Indexed(unique=True)]

    # 任务标题
    title: str
    # 任务描述
    description: str

    # 创建时间
    create_time: int
    # 创建人ID
    creator_id: str

    # 任务状态
    status: schemas.task.TaskStatus

    # 工具配置
    tool_config: dict

    # 问卷分发次数
    distribute_count: int

    # 问卷答题限制时间
    expire_time: int

    # 每名标注员下发题数上限（0 表示不限制，下发全部）
    distribute_label_count: int = 0

    # 质检数据是否已提交（提交后质检员不可再修改质检结果）—— 任务级（已弃用，保留兼容）
    inspect_submitted: bool = False

    # 已提交质检数据的标注员 user_id 列表（按标注员粒度锁定，提交后不可再修改其质检结果）
    inspect_submitted_users: list[str] = []

    # 已提交验收数据的标注员 user_id 列表（提交后管理员不可再修改其验收结果，数据产出）
    accept_submitted_users: list[str] = []

    # 送审比例（百分比，0-100）：上一环节已完成的数据按此比例抽样自动流入下一环节。
    # 100=全部送审；标注→质检、质检→验收均使用此比例。
    sample_ratio: int = 100

    # 执行团队
    teams: list[UUID]

    class Settings:
        use_revision = True


class LabelTaskCreate(BaseModel):
    """
    标注任务创建
    """

    task_id: UUID = Field(default_factory=uuid4)
    title: str
    description: str
    create_time: int = Field(default_factory=lambda: int(time.time()))
    creator_id: str
    status: schemas.task.TaskStatus = schemas.task.TaskStatus.CREATED
    tool_config: dict
    distribute_count: int
    expire_time: int = 0
    distribute_label_count: int = 0
    sample_ratio: int = 100
    teams: list[UUID] = Field(default_factory=list)


class LabelTaskUpdate(BaseModel):
    """
    标注任务更新
    """

    title: str | None = Field(default=None)
    description: str | None = Field(default=None)
    status: schemas.task.TaskStatus | None  = Field(default=None)
    tool_config: dict | None = Field(default=None)
    distribute_count: int | None = Field(default=None)
    expire_time: int | None = Field(default=None)
    distribute_label_count: int | None = Field(default=None)
    sample_ratio: int | None = Field(default=None)
    teams: list[UUID] | None = Field(default=None)
