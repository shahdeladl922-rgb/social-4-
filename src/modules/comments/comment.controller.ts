import { Router } from "express";
const commentRouter = Router();
import CS from "./comment.service"
import { multer_cloud } from "../../common/middleware/multer.cloud";
import { authentication } from "../../common/middleware/authentication";
import { Validation } from "../../common/middleware/validation";
import { createCommentSchema, createReplyCommentSchema, updateCommentSchema } from "./comment.validate";





commentRouter.post("/",authentication,multer_cloud({}).array("attachments",5),Validation(createCommentSchema),CS.createComment);
commentRouter.get("/:postId",CS.getPostComments);
commentRouter.get("/details/:commentId",CS.getSingleComment);
commentRouter.post("/:commentId/reply",authentication,multer_cloud({}).array("attachments",5),Validation(createReplyCommentSchema),CS.createReplyComment);
commentRouter.patch("/:commentId",authentication,multer_cloud({}).array("attachments",5),Validation(updateCommentSchema),CS.updateComment);
commentRouter.delete("/:commentId",authentication,CS.deleteComment);


export default commentRouter;