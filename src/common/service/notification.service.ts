import { App , initializeApp , cert } from "firebase-admin";
import { getMessaging } from "firebase-admin/messaging";
import {readFileSync} from "node:fs";
import {join} from "node:path"


// impot x from "../../config/social-app1-fc60f-firebase-adminsdk-fbsvc-0b1c714cf1.json"

class NotificationSevice {
    private client : App
    constructor(){
        this.client = initializeApp({
    credential:cert(
    JSON.parse(
        readFileSync(join(__dirname,"../../config/social-app1-fc60f-firebase-adminsdk-fbsvc-0b1c714cf1.json")) as unknown as string
    )
  )
});
    }

    async sendNotification({tokens,data}:{tokens:string[],data:{title:string,body:string}}){
return await getMessaging(this.client).sendEachForMulticast({
    tokens,
    data
})
    }
}

export default new NotificationSevice();