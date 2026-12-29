package com.itheima.service.impl;

import com.itheima.mapper.DeptMapper;
import org.springframework.beans.factory.annotation.Autowired;

import com.itheima.pojo.Dept;

import java.time.LocalDateTime;
import java.util.List;

import com.itheima.service.DeptService;
import org.springframework.stereotype.Service;

@Service
public class DeptServiceimpl implements DeptService {
    @Autowired
    private DeptMapper deptMapper;

    public List<Dept> findAll(){
        return deptMapper.findAll();
        
    }

    public int deleteById(Integer deptId){
        return deptMapper.deleteById(deptId);
    }

    public void save(Dept dept){
        dept.setCreateTime(LocalDateTime.now());
        dept.setUpdateTime(LocalDateTime.now());
        deptMapper.insertDept(dept);
    }

    public Dept getById(Integer id){
        return deptMapper.getById(id);
    }

    public void updateDept(Dept dept){

        dept.setUpdateTime(LocalDateTime.now());
        deptMapper.updateDept(dept);
    }
}


