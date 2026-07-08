const zod=require("zod");

const loginschema=zod.object({
    email:zod.string().trim().toLowerCase().email(),
    password:zod.string().min(6)
})
module.exports={loginschema};
