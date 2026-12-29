package com.itheima.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class PageController {
    @GetMapping(value = "/depts", produces = "text/html")
    public String departments() {
        return "forward:/index.html";
    }
}
