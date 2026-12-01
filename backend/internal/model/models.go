package model

import (
	"time"
)

type Role string

const (
	RoleOwner Role = "OWNER"
	RoleGuest Role = "GUEST"
)

type User struct {
	ID           string    `json:"id" db:"id"`
	RoleID       int       `json:"role_id" db:"role_id"`
	Role         Role      `json:"role" db:"role"`
	Name         string    `json:"name" db:"name"`
	Email        string    `json:"email" db:"email"`
	Phone        string    `json:"phone" db:"phone"`
	PasswordHash string    `json:"-" db:"password_hash"`
	AvatarURL    string    `json:"avatar_url,omitempty" db:"avatar_url"`
	CreatedAt    time.Time `json:"created_at" db:"created_at"`
	UpdatedAt    time.Time `json:"updated_at" db:"updated_at"`
}

type Property struct {
	ID          string    `json:"id" db:"id"`
	OwnerID     string    `json:"owner_id" db:"owner_id"`
	Name        string    `json:"name" db:"name"`
	Slug        string    `json:"slug" db:"slug"`
	Description string    `json:"description" db:"description"`
	Location    string    `json:"location" db:"location"`
	Address     string    `json:"address" db:"address"`
	Latitude    float64   `json:"latitude" db:"latitude"`
	Longitude   float64   `json:"longitude" db:"longitude"`
	Status      string    `json:"status" db:"status"`
	Rating      float64   `json:"rating" db:"rating"`
	ReviewCount int       `json:"review_count" db:"review_count"`
	Facilities  []string  `json:"facilities,omitempty"`
	Rules       []string  `json:"rules,omitempty"`
	Images      []string  `json:"images,omitempty"`
	CreatedAt   time.Time `json:"created_at" db:"created_at"`
	UpdatedAt   time.Time `json:"updated_at" db:"updated_at"`
}

type Unit struct {
	ID          string    `json:"id" db:"id"`
	PropertyID  string    `json:"property_id" db:"property_id"`
	Name        string    `json:"name" db:"name"`
	UnitNumber  string    `json:"unit_number" db:"unit_number"`
	Description string    `json:"description" db:"description"`
	Price       int64     `json:"price" db:"price"` // IDR integer
	Capacity    int       `json:"capacity" db:"capacity"`
	Bedrooms    int       `json:"bedrooms" db:"bedrooms"`
	Bathrooms   int       `json:"bathrooms" db:"bathrooms"`
	Status      string    `json:"status" db:"status"` // Available, Occupied, Maintenance, Inactive
	Amenities   []string  `json:"amenities,omitempty"`
	Images      []string  `json:"images,omitempty"`
	CreatedAt   time.Time `json:"created_at" db:"created_at"`
	UpdatedAt   time.Time `json:"updated_at" db:"updated_at"`
}

type Booking struct {
	ID             string    `json:"id" db:"id"`
	GuestID        string    `json:"guest_id" db:"guest_id"`
	GuestName      string    `json:"guest_name,omitempty"`
	GuestEmail     string    `json:"guest_email,omitempty"`
	GuestPhone     string    `json:"guest_phone,omitempty"`
	PropertyID     string    `json:"property_id" db:"property_id"`
	PropertyName   string    `json:"property_name,omitempty"`
	UnitID         string    `json:"unit_id" db:"unit_id"`
	UnitName       string    `json:"unit_name,omitempty"`
	CheckIn        string    `json:"check_in" db:"check_in"`
	CheckOut       string    `json:"check_out" db:"check_out"`
	NumberOfGuests int       `json:"number_of_guests" db:"number_of_guests"`
	PricePerNight  int64     `json:"price_per_night" db:"price_per_night"` // IDR
	TotalNights    int       `json:"total_nights" db:"total_nights"`
	Subtotal       int64     `json:"subtotal" db:"subtotal"` // IDR
	Discount       int64     `json:"discount" db:"discount"` // IDR
	AdditionalFee  int64     `json:"additional_fee" db:"additional_fee"` // IDR
	TotalPrice     int64     `json:"total_price" db:"total_price"` // IDR
	BookingStatus  string    `json:"booking_status" db:"booking_status"`
	PaymentStatus  string    `json:"payment_status" db:"payment_status"`
	PaymentMethod  string    `json:"payment_method,omitempty" db:"payment_method"`
	Notes          string    `json:"notes,omitempty" db:"notes"`
	CreatedAt      time.Time `json:"created_at" db:"created_at"`
	UpdatedAt      time.Time `json:"updated_at" db:"updated_at"`
}

type Payment struct {
	ID              string     `json:"id" db:"id"`
	BookingID       string     `json:"booking_id" db:"booking_id"`
	GuestID         string     `json:"guest_id" db:"guest_id"`
	Amount          int64      `json:"amount" db:"amount"` // IDR
	Method          string     `json:"method" db:"method"`
	Provider        string     `json:"provider,omitempty" db:"provider"`
	Status          string     `json:"status" db:"status"`
	ProofURL        string     `json:"proof_url,omitempty" db:"proof_url"`
	TransactionTime time.Time  `json:"transaction_time" db:"transaction_time"`
	VerifiedAt      *time.Time `json:"verified_at,omitempty" db:"verified_at"`
	Notes           string     `json:"notes,omitempty" db:"notes"`
}
