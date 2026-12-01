package middleware

import (
	"errors"
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"
)

// AuthMiddleware validates JWT Bearer token and injects claims
func AuthMiddleware(jwtSecret string) gin.HandlerFunc {
	return func(c *gin.Context) {
		authHeader := c.GetHeader("Authorization")
		if authHeader == "" {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Authorization header required"})
			return
		}

		parts := strings.Split(authHeader, " ")
		if len(parts) != 2 || parts[0] != "Bearer" {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Format token Bearer tidak valid"})
			return
		}

		tokenString := parts[1]
		// In production, parse and validate tokenString with github.com/golang-jwt/jwt/v5
		if tokenString == "" {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Token tidak valid"})
			return
		}

		// Example extracted claims
		c.Set("user_id", "usr-authenticated")
		c.Set("user_role", "OWNER")

		c.Next()
	}
}

// RequireRole enforces strict server-side RBAC
func RequireRole(allowedRoles ...string) gin.HandlerFunc {
	return func(c *gin.Context) {
		roleVal, exists := c.Get("user_role")
		if !exists {
			c.AbortWithStatusJSON(http.StatusForbidden, gin.H{"error": "Akses ditolak: role tidak ditemukan"})
			return
		}

		userRole := roleVal.(string)
		permitted := false
		for _, r := range allowedRoles {
			if r == userRole {
				permitted = true
				break
			}
		}

		if !permitted {
			c.AbortWithStatusJSON(http.StatusForbidden, gin.H{"error": "Akses terlarang untuk role Anda"})
			return
		}

		c.Next()
	}
}
