import { Router } from "express";
const authRouter = Router();
import AS from "./auth.service"
import { Validation } from "../../common/middleware/validation";
import { loginSchema, signUpSchema } from "./auth.validation";
import { multer_cloud } from "../../common/middleware/multer.cloud";
import { Store_Eunm } from "../../common/enum/multer.enum";



authRouter.post("/signup",Validation(signUpSchema),AS.signUp);

// authRouter.post("/test",multer_cloud({}).single("attachment"),AS.test);
// authRouter.post("/test",multer_cloud({store_type:Store_Eunm.disk}).single("attachment"),AS.test);
authRouter.post("/test",multer_cloud({store_type:Store_Eunm.disk}).array("attachments"),AS.test);

authRouter.patch("/resend-otp",AS.reSendOtp);
authRouter.patch("/confirm-email",AS.confirmEmail);
authRouter.post("/login",Validation(loginSchema),AS.login);
authRouter.post("/refresh-token",AS.refreshToken);
authRouter.post("/signin/gmail", AS.signinWithGmail);
authRouter.patch("/reset-password", AS.resetPassword);

export default authRouter;