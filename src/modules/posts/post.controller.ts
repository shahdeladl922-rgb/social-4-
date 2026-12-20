import { Router } from "express";
const postRouter = Router();
import PS from "./post.service"
import { multer_cloud } from "../../common/middleware/multer.cloud";
import { authentication } from "../../common/middleware/authentication";
import { Validation } from "../../common/middleware/validation";
import { createPostSchema, updatePostSchema } from "./post.validate";




postRouter.post("/",authentication,multer_cloud({}).array("attachments",5),Validation(createPostSchema),PS.createPost);
postRouter.patch("/postId",authentication,multer_cloud({}).array("attachments",5),Validation(updatePostSchema),PS.updatePost);
postRouter.get("/",authentication,PS.getPosts);
postRouter.get("/:postId",authentication,PS.getSinglePost);
postRouter.delete("/:postId",authentication,PS.deletePost);

export default postRouter;