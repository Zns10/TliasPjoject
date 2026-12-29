package com.itheima.controller;

import com.itheima.pojo.Dept;
import com.itheima.pojo.Result;
import com.itheima.service.DeptService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController

public class DeptController {
    @Autowired
    private DeptService deptservice;
    //响应给什么样的数据
    @GetMapping(value = "/depts", produces = "application/json")
    public Result list(){
        System.out.println("查询全部的部门数据");
        List<Dept>deptList=deptservice.findAll();
        return Result.success(deptList);
    }
    @DeleteMapping("/depts")
    public Result delete(@RequestParam(value = "id", required = false) Integer id,
                         @RequestParam(value = "deptId", required = false) Integer deptId){
        if (id != null && deptId != null && !id.equals(deptId)) {
            return Result.error("id 与 deptId 不一致，请只传入一个部门 ID");
        }
        Integer targetId = id != null ? id : deptId;
        if (targetId == null || targetId <= 0) {
            return Result.error("请传入有效的部门 ID，例如 /depts?id=1");
        }
        int affectedRows = deptservice.deleteById(targetId);
        return affectedRows == 1 ? Result.success() : Result.error("部门不存在或已被删除，请刷新列表");
    }

    //新增部门
    @PostMapping("/depts")
    public Result addDept(@RequestBody Dept dept){
        System.out.println("请输入新增用户的信息");
        deptservice.save(dept);
        return Result.success();

    }

    @GetMapping("/depts/{id}")
   public Result getById(@PathVariable Integer id){
        System.out.println("根据id查询"+id);
        Dept dept = deptservice.getById(id);
        return Result.success(dept);
    }

    @PutMapping("/depts")
    public Result update(@RequestBody Dept dept){
        System.out.println("修改信息");
        deptservice.updateDept(dept);
        return Result.success();
    }
}
