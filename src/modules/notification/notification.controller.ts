import { Router } from "express";
const notificationRouter = Router();
import NS from "./notification.service"
import { authentication } from "../../common/middleware/authentication";


notificationRouter.get("/",authentication,NS.getNotifications);
notificationRouter.get("/unseen-count",authentication,NS.getUnseenNotificationsCount);
notificationRouter.patch("/:notificationId/seen",authentication,NS.markNotificationAsSeen);
notificationRouter.patch("/seen-all",authentication,NS.markAllNotificationsAsSeen);
notificationRouter.delete("/:notificationId",authentication,NS.deleteNotification);



export default notificationRouter;