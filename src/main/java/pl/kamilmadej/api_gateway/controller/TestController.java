package pl.kamilmadej.api_gateway.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/test")
public class TestController {

    @GetMapping("/hello")
    public String hello(@RequestHeader(value = "X-User-Id", required = false) String userId) {
        if (userId == null) userId = "guest";
        return "Hello, user " + userId;
    }
}