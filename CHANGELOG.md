## [1.1.5]
### improvement
- Set `Role=null` after register, so the ADMIN's can set role & subgroup names for each person. [issue](https://github.com/Alireza-ALZ/University-Circulars-Backend/issues/12)
- Add `SubgroupCategoryAccess`, `UserSubgroupAssignment` & `UserSubgroup` to support subgroup categories. [issue](https://github.com/Alireza-ALZ/University-Circulars-Backend/issues/12)
## [1.1.4]
### docs
- Update documents of project based on new requirements. [issue](https://github.com/Alireza-ALZ/University-Circulars-Backend/issues/10)
## [1.1.3]
### refactor
- Seperate `swagger` configs from router codes. [issue](https://github.com/Alireza-ALZ/University-Circulars-Backend/issues/7)
- Add `prettier` package & config files for it. [issue](https://github.com/Alireza-ALZ/University-Circulars-Backend/issues/7)
## [1.1.2]
### refactor
- Use `Joi` instead of `zod` package for schema validation. [issue](https://github.com/Alireza-ALZ/University-Circulars-Backend/issues/6)
- Make `SUPER_ADMIN` env's REQUIRED. [issue](https://github.com/Alireza-ALZ/University-Circulars-Backend/issues/6)
## [1.1.1]
### test
- Add `unit` & `integration` test for project (`Health` & `Auth`). [issue](https://github.com/Alireza-ALZ/University-Circulars-Backend/issues/3)
## [1.1.0]
### feature
- Implement `Authentication` & `Authorization`. [issue](https://github.com/Alireza-ALZ/University-Circulars-Backend/issues/1)
    - **register** (POST)
    - **login** (POST)
    - **reset-password** (POST)
    - **forgot-password** (POST)
    - **me** (GET)
## [1.0.0]
### feature
- First commit of project :|
