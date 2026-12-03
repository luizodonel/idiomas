package com.europass.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.RequestMapping;

/**
 * Garante o fallback SPA do Angular quando servido de forma unificada pelo Spring Boot no Coolify.
 */
@Controller
public class SpaForwardController {

    @RequestMapping(value = {"/", "/login", "/aulas", "/exercicios", "/agenda", "/perfil"})
    public String forwardAngularRoutes() {
        return "forward:/index.html";
    }
}
