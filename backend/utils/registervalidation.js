const zod=require("zod");
const deptSchema = zod.enum(["roads","water","waste","electricity","other"]);
const locationSchema = zod.object({
    city:zod.string().trim().min(2)
});

const citizenregisterSchema=zod.object({
    name:zod.string().trim().min(3),
    email:zod.string().trim().toLowerCase().email(),
    password:zod.string().min(6),
    
});
const adminregisterSchema=zod.object({  
    name:zod.string().trim().min(3),
    email:zod.string().trim().toLowerCase().email().refine((email) => email.endsWith("@admin.com"), {
        message: "Admin email must end with @admin.com",
    }),
    password:zod.string().min(6),
    dept:deptSchema,
    location:locationSchema
}
);
const staffregisterSchema=zod.object({  
    name:zod.string().trim().min(3),
    email:zod.string().trim().toLowerCase().email().refine((email) => email.endsWith("@staff.com"), {
        message: "Staff email must end with @staff.com",
    }),
    password:zod.string().min(6),
    dept:deptSchema,
    location:locationSchema
}
);
const loginschema=zod.object({
    email:zod.string().trim().toLowerCase().email(),
    password:zod.string().min(6)
})
module.exports={citizenregisterSchema,adminregisterSchema,staffregisterSchema};
