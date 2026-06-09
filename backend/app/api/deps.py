from fastapi import Depends, Request
from loguru._logger import Logger

from fastapi import Depends
from fastapi.security import APIKeyCookie

from app import crud, schemas
from app.core import exceptions
from app.core.security import verify_access_token

oauth2_scheme = APIKeyCookie(name="access_token", auto_error=False)

# 运营端(operator) / 标注端(supplier) / 质检员(inspector) 使用各自独立的会话 cookie，
# 由前端请求头 X-App 指定，从而让不同角色可以在同一浏览器同时登录不同账号。
OPERATOR_COOKIE = "access_token_operator"
SUPPLIER_COOKIE = "access_token_supplier"
INSPECTOR_COOKIE = "access_token_inspector"
LEGACY_COOKIE = "access_token"


def resolve_token_cookie_name(request: Request) -> str:
    app = (request.headers.get("x-app") or "").lower()
    if app == "supplier":
        return SUPPLIER_COOKIE
    if app == "inspector":
        return INSPECTOR_COOKIE
    if app == "operator":
        return OPERATOR_COOKIE
    return LEGACY_COOKIE


def get_token_from_request(request: Request) -> str | None:
    app = (request.headers.get("x-app") or "").lower()
    if app == "supplier":
        return request.cookies.get(SUPPLIER_COOKIE)
    if app == "inspector":
        return request.cookies.get(INSPECTOR_COOKIE)
    if app == "operator":
        return request.cookies.get(OPERATOR_COOKIE)
    # 无 X-App 头（如浏览器直接 GET 下载导出文件）：导出均为运营端功能，
    # 回退到运营端 cookie（兼容旧的共享 cookie）。
    return request.cookies.get(OPERATOR_COOKIE) or request.cookies.get(LEGACY_COOKIE)


async def get_logger(
    request: Request,
) -> Logger:
    return request.state.logger


async def get_current_user(request: Request):
    token = get_token_from_request(request)
    if not token:
        raise exceptions.TOKEN_INVALID
    try:
        payload = verify_access_token(token)
        username = payload.get("sub")
        if username is None:
            raise exceptions.TOKEN_INVALID
        user = await crud.user.query(name=username).first_or_none()
        if user is None:
            raise exceptions.USER_NOT_EXIST
    except Exception as e:
        raise e
    return user


async def get_current_team(
    user: schemas.user.DoUser = Depends(get_current_user),
):
    teams = await crud.team.query(user_id=user.user_id).to_list()

    return teams


# 用户是管理员或运营
async def is_admin_or_operator(
    user: schemas.user.DoUser = Depends(get_current_user),
) -> None:
    if user.role not in [
        schemas.user.UserType.ADMIN,
        schemas.user.UserType.SUPER_ADMIN,
    ]:
        raise exceptions.USER_PERMISSION_DENIED

    return


# 用户是管理员/运营/质检员（质检相关接口使用）
async def is_admin_operator_or_inspector(
    user: schemas.user.DoUser = Depends(get_current_user),
) -> None:
    if user.role not in [
        schemas.user.UserType.ADMIN,
        schemas.user.UserType.SUPER_ADMIN,
        schemas.user.UserType.INSPECTOR,
    ]:
        raise exceptions.USER_PERMISSION_DENIED

    return
