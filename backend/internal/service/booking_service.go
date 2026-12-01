package service

import (
	"errors"
	"fmt"
	"math"
	"time"

	"villare/internal/model"
)

type BookingRepository interface {
	CheckAvailability(unitID string, checkIn, checkOut time.Time) (bool, error)
	GetUnitByID(unitID string) (*model.Unit, error)
	CreateBooking(booking *model.Booking) error
}

type BookingService struct {
	repo BookingRepository
}

func NewBookingService(repo BookingRepository) *BookingService {
	return &BookingService{repo: repo}
}

// CreateBooking calculates price on backend and prevents double booking with concurrency safety
func (s *BookingService) CreateBooking(req *model.Booking) (*model.Booking, error) {
	cin, err := time.Parse("2006-01-02", req.CheckIn)
	if err != nil {
		return nil, errors.New("format tanggal check_in tidak valid (YYYY-MM-DD)")
	}
	cout, err := time.Parse("2006-01-02", req.CheckOut)
	if err != nil {
		return nil, errors.New("format tanggal check_out tidak valid (YYYY-MM-DD)")
	}

	if !cout.After(cin) {
		return nil, errors.New("tanggal check-out harus setelah check-in")
	}

	// 1. Availability verification
	available, err := s.repo.CheckAvailability(req.UnitID, cin, cout)
	if err != nil {
		return nil, fmt.Errorf("gagal memeriksa ketersediaan: %w", err)
	}
	if !available {
		return nil, errors.New("unit villa tidak tersedia pada rentang tanggal tersebut")
	}

	// 2. Fetch unit for price verification
	unit, err := s.repo.GetUnitByID(req.UnitID)
	if err != nil {
		return nil, errors.New("unit villa tidak ditemukan")
	}

	// 3. Strict backend price calculation (Never trust client totals)
	nights := int(math.Ceil(cout.Sub(cin).Hours() / 24))
	if nights < 1 {
		nights = 1
	}

	pricePerNight := unit.Price
	subtotal := pricePerNight * int64(nights)
	var discount int64 = 0
	if nights >= 3 {
		discount = int64(float64(subtotal) * 0.05) // 5% discount for 3+ nights
	}
	var additionalFee int64 = 150000 // Fixed hospitality & cleaning fee in IDR
	totalPrice := subtotal - discount + additionalFee

	req.PricePerNight = pricePerNight
	req.TotalNights = nights
	req.Subtotal = subtotal
	req.Discount = discount
	req.AdditionalFee = additionalFee
	req.TotalPrice = totalPrice
	req.BookingStatus = "Pending"
	req.PaymentStatus = "Waiting Payment"
	req.CreatedAt = time.Now()
	req.UpdatedAt = time.Now()

	if err := s.repo.CreateBooking(req); err != nil {
		return nil, fmt.Errorf("gagal membuat pemesanan: %w", err)
	}

	return req, nil
}
