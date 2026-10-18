import swaggerJSDoc from "swagger-jsdoc";
import { env } from "./env.js";

const swaggerOptions = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "University Circular Management & Q&A API",
      version: "1.0.0",
      description:
        "REST API documentation for university circulars management, attachments, and ticketing system.",
      contact: {
        name: "Backend Engineering Team",
      },
    },
    servers: [
      {
        url: `http://localhost:${env.PORT}/api/v1`,
        description: "Development Server (v1)",
      },
    ],
    components: {
      securitySchemes: {
        BearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
          description: "Enter your JWT token: Bearer <token>",
        },
      },
      schemas: {
        ApiError: {
          type: "object",
          properties: {
            code: {
              type: "string",
              example: "VALIDATION_ERROR",
            },
            details: {
              nullable: true,
              example: null,
            },
          },
        },
        ApiResponse: {
          type: "object",
          properties: {
            success: {
              type: "boolean",
              example: true,
            },
            statusCode: {
              type: "integer",
              example: 200,
            },
            message: {
              type: "string",
              example: "Operation completed successfully",
            },
            data: {
              nullable: true,
            },
            error: {
              $ref: "#/components/schemas/ApiError",
              nullable: true,
            },
          },
        },
      },
    },
  },
  apis: ["./src/routes/*.js", "./src/controllers/*.js"],
};

export const swaggerSpec = swaggerJSDoc(swaggerOptions);
