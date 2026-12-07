package com.novabank.api;

import io.restassured.RestAssured;
import io.restassured.http.ContentType;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.Map;

import static io.restassured.RestAssured.given;
import static io.restassured.module.jsv.JsonSchemaValidator.matchesJsonSchemaInClasspath;
import static org.hamcrest.Matchers.equalTo;
import static org.hamcrest.Matchers.notNullValue;

class NovaBankApiTest {

    private static String customerToken;
    private static String adminToken;

    @BeforeAll
    static void setup() {
        RestAssured.baseURI = System.getProperty("baseUrl", "http://localhost:3000");

        customerToken = loginAndGetToken("cliente@novabank.com", "Cliente123!");
        adminToken = loginAndGetToken("admin@novabank.com", "Admin123!");
    }

    private static String loginAndGetToken(String email, String password) {
        return given()
                .contentType(ContentType.JSON)
                .body(Map.of("email", email, "password", password))
            .when()
                .post("/api/auth/login")
            .then()
                .statusCode(200)
                .body("token", notNullValue())
                .extract()
                .path("token");
    }

    @Test
    @DisplayName("API-01: Consultar cuenta sin token responde 401 Unauthorized")
    void accountWithoutTokenShouldReturn401() {
        given()
        .when()
            .get("/api/accounts/me")
        .then()
            .statusCode(401);
    }

    @Test
    @DisplayName("API-02: Cliente autenticado consulta su cuenta y recibe 200 OK")
    void customerShouldGetOwnAccount() {
        given()
            .header("Authorization", "Bearer " + customerToken)
        .when()
            .get("/api/accounts/me")
        .then()
            .statusCode(200)
            .body("role", equalTo("customer"))
            .body("accountNumber", notNullValue());
    }

    @Test
    @DisplayName("API-03: Cliente no puede acceder a auditoría admin (403 Forbidden)")
    void customerShouldNotAccessAdminAudit() {
        given()
            .header("Authorization", "Bearer " + customerToken)
        .when()
            .get("/api/admin/audit")
        .then()
            .statusCode(403);
    }

    @Test
    @DisplayName("API-04: Auditoría admin cumple el contrato JSON Schema (Bug #2)")
    void adminAuditShouldMatchJsonSchema() {
        given()
            .header("Authorization", "Bearer " + adminToken)
        .when()
            .get("/api/admin/audit")
        .then()
            .statusCode(200)
            .body(matchesJsonSchemaInClasspath("schemas/audit-schema.json"));
    }

    @Test
    @DisplayName("API-05: Transferencia con monto 0 debe rechazarse con 400 (Bug #1)")
    void zeroAmountTransferShouldReturn400() {
        given()
            .header("Authorization", "Bearer " + customerToken)
            .contentType(ContentType.JSON)
            .body(Map.of(
                "toAccount", "NB-5500",
                "amount", 0,
                "concept", "Prueba borde RestAssured"
            ))
        .when()
            .post("/api/transfers")
        .then()
            .statusCode(400);
    }
}