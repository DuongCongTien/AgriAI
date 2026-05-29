import logging

from sqlalchemy import desc
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.models.alert import PriceAlert
from app.models.crop import Crop
from app.models.user import User
from app.repositories.common import ensure_crop, ensure_user, to_db_alert_condition

logger = logging.getLogger(__name__)

NOTIFY_METHODS = {
    "email": "Email",
    "zalo": "Zalo",
    "sms": "SMS",
    "app": "App",
}


def create_alert(db: Session, **data) -> PriceAlert:
    receiver = data.pop("receiver", None)
    crop_name = data.pop("crop_name", None)
    crop_id = data.pop("crop_id", None)
    user_id = data.pop("user_id", None)
    crop = db.query(Crop).filter(Crop.CropID == crop_id).first() if crop_id else None
    if crop is None:
        crop = ensure_crop(db, crop_name or "Nông sản")
    user = db.query(User).filter(User.UserID == user_id).first() if user_id else None
    if user is None:
        user = ensure_user(db, receiver=receiver, region=data.get("region"))
    if not receiver:
        channel = (data.get("notification_channel") or "email").lower()
        if channel == "sms":
            receiver = user.PhoneNumber
        elif channel == "zalo":
            receiver = user.ZaloID
        elif channel == "email":
            receiver = user.Email
    alert = PriceAlert(
        UserID=user.UserID,
        CropID=crop.CropID,
        Region=data["region"],
        TargetPrice=data["target_price"],
        AlertType=to_db_alert_condition(data.get("condition")),
        NotifyMethod=NOTIFY_METHODS.get((data.get("notification_channel") or "email").lower(), "Email"),
        Receiver=receiver,
        IsActive=data.get("is_active", True),
    )
    alert._crop_name = crop_name
    alert._receiver = receiver
    try:
        db.add(alert)
        db.commit()
        db.refresh(alert)
    except SQLAlchemyError as exc:
        db.rollback()
        logger.exception("Cannot persist alert subscription into DB")
        raise RuntimeError("Cannot persist alert subscription into DB") from exc
    return alert


def get_alerts(db: Session, active_only: bool = False, user_id: int | None = None) -> list[PriceAlert]:
    try:
        query = db.query(PriceAlert)
        if active_only:
            query = query.filter(PriceAlert.IsActive == True)
        if user_id:
            query = query.filter(PriceAlert.UserID == user_id)
        return query.order_by(desc(PriceAlert.CreatedAt)).all()
    except SQLAlchemyError as exc:
        db.rollback()
        logger.exception("Cannot load alert subscriptions from DB")
        raise RuntimeError("Cannot load alert subscriptions from DB") from exc


def get_alert_by_id(db: Session, alert_id: int) -> PriceAlert | None:
    try:
        return db.query(PriceAlert).filter(PriceAlert.AlertID == alert_id).first()
    except SQLAlchemyError as exc:
        db.rollback()
        logger.exception("Cannot load alert subscription %s from DB", alert_id)
        raise RuntimeError("Cannot load alert subscription from DB") from exc


def deactivate_alert(db: Session, alert_id: int) -> PriceAlert | None:
    alert = get_alert_by_id(db, alert_id)
    if not alert:
        return None
    alert.IsActive = False
    try:
        db.add(alert)
        db.commit()
        db.refresh(alert)
    except SQLAlchemyError:
        db.rollback()
    return alert


def get_alert_receiver(db: Session, alert: PriceAlert) -> str:
    if getattr(alert, "_receiver", None):
        return alert._receiver
    if getattr(alert, "Receiver", None):
        return alert.Receiver
    try:
        from app.models.user import User

        user = db.query(User).filter(User.UserID == alert.UserID).first()
        if user:
            return user.Email or user.PhoneNumber or user.ZaloID or ""
    except SQLAlchemyError:
        db.rollback()
    return ""


def get_alert_crop_name(db: Session, alert: PriceAlert) -> str:
    if getattr(alert, "_crop_name", None):
        return alert._crop_name
    try:
        from app.models.crop import Crop

        crop = db.query(Crop).filter(Crop.CropID == alert.CropID).first()
        if crop:
            return crop.CropName
    except SQLAlchemyError:
        db.rollback()
    return ""
