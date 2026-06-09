"""质检员专用接口。

质检员（INSPECTOR）登录标注平台后，可以查看并打回标注员的数据，但不具备
管理员的建任务/导入导出/管团队等权限。这里复用运营端已有的处理逻辑（直接调用
其处理函数，绕过运营端路由的管理员网关），并由本路由的
`is_admin_operator_or_inspector` 依赖统一鉴权。
"""

from fastapi import APIRouter, Body, Depends

from app import schemas
from app.api import deps
from app.api.v1.endpoints.operator import label_task as op

router = APIRouter(
    prefix="/inspector/task/label",
    tags=["inspector"],
    dependencies=[Depends(deps.is_admin_operator_or_inspector)],
)


@router.post(
    "/list",
    summary="质检-任务列表",
    response_model=schemas.operator.task.RespListLabelTask,
)
async def inspector_list_label_task(
    req: schemas.operator.task.ReqListTask = Body(...),
    user: schemas.user.DoUser = Depends(deps.get_current_user),
):
    return await op.list_label_task(req, user)


@router.post(
    "/detail",
    summary="质检-任务详情",
    response_model=schemas.operator.task.RespGetLabelTask,
)
async def inspector_get_label_task(
    req: schemas.task.DoTaskBase = Body(...),
):
    return await op.get_label_task(req)


@router.post(
    "/record/group/user",
    summary="质检-用户维度统计",
    response_model=schemas.operator.task.RespGroupRecordByUser,
)
async def inspector_group_record_by_user(
    req: schemas.operator.task.ReqGroupRecordByUser = Body(...),
):
    return await op.group_record_by_user(req, inspect_scope=True)


@router.post(
    "/data/preview/ids",
    summary="质检-预览数据id",
    response_model=schemas.operator.task.RespPreviewDataID,
)
async def inspector_preview_data_ids(
    req: schemas.operator.task.ReqPreviewDataID = Body(...),
):
    return await op.preview_data_ids(req)


@router.post(
    "/data/preview",
    summary="质检-预览数据",
    response_model=schemas.operator.task.RespPreviewData,
)
async def inspector_preview_data(
    req: schemas.operator.task.ReqPreviewData = Body(...),
):
    return await op.preview_data(req)


@router.post(
    "/data/list_by_questionnaire_id",
    summary="质检-按问卷取数据id",
    response_model=schemas.operator.task.RespQuestionnaireDataIDs,
)
async def inspector_list_by_questionnaire_id(
    req: schemas.operator.task.ReqQuestionnaireDataIDs = Body(...),
):
    return await op.list_by_questionnaire_id(req)


@router.post(
    "/record/list",
    summary="质检-记录列表",
    response_model=schemas.operator.task.RespRecordList,
)
async def inspector_record_list(
    req: schemas.operator.task.ReqRecordList = Body(...),
):
    return await op.record_list(req)


@router.post(
    "/data/reject",
    summary="质检-打回数据",
)
async def inspector_reject_data(
    req: schemas.operator.task.ReqRejectData = Body(...),
    user: schemas.user.DoUser = Depends(deps.get_current_user),
):
    return await op.reject_data(req, user)


@router.post(
    "/data/pass",
    summary="质检-通过数据",
)
async def inspector_pass_data(
    req: schemas.operator.task.ReqRejectData = Body(...),
    user: schemas.user.DoUser = Depends(deps.get_current_user),
):
    return await op.pass_data(req, user)


@router.post(
    "/data/cancel_pass",
    summary="质检-撤销通过",
)
async def inspector_cancel_pass_data(
    req: schemas.operator.task.ReqRejectData = Body(...),
    user: schemas.user.DoUser = Depends(deps.get_current_user),
):
    return await op.cancel_pass_data(req, user)


@router.post(
    "/inspect/submit",
    summary="质检-提交数据",
)
async def inspector_submit_inspect_data(
    req: schemas.operator.task.ReqRejectData = Body(...),
    user: schemas.user.DoUser = Depends(deps.get_current_user),
):
    return await op.submit_inspect_data(req, user)
