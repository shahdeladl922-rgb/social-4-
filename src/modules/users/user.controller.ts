import { Router } from "express";
const userRouter = Router();
import US from "./user.service"
import { authentication } from "../../common/middleware/authentication";


userRouter.get("/profile",authentication,US.getProfile);
userRouter.patch("/update-profile",authentication,US.updateProfile);
userRouter.post("/follow/:userId",authentication,US.follow);
userRouter.patch("/unfollow/:userId",authentication,US.unFollow);
userRouter.get("/search",authentication,US.search);
userRouter.patch("/privacy",authentication,US.changePrivacy);

export default userRouter;