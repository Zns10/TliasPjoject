package com.itheima.mapper;

import com.itheima.pojo.Dept;
import java.util.List;

import org.apache.ibatis.annotations.*;

@Mapper
public interface DeptMapper {

    @Select("select *from dept order by update_time desc")
    public List<Dept>findAll();

    @Delete("delete from dept where id = #{deptId}")
    int deleteById(@Param("deptId") Integer deptId);

    //添加部门
    @Insert("insert into dept(name,create_time,update_time) values(#{name},#{createTime},#{updateTime})")
    public void insertDept(Dept dept);

    @Select("select * from dept where id = #{id}")
    public Dept getById(Integer id);

    @Update("update dept set name = #{name},update_time = #{updateTime} where id = #{id}")
    public void updateDept(Dept dept);
}
