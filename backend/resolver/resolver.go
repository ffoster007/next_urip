package resolver

import (
	"context"
	"net"
	"time"
)

// Result represents the resolution result
// IPv4 and IPv6 are lists of textual IP addresses.
// Duration is how long the lookup took.
// If Err is non-nil, the lookup failed.
type Result struct {
	IPv4     []string      `json:"ipv4"`
	IPv6     []string      `json:"ipv6"`
	Duration time.Duration `json:"-"`
}

// Resolve performs a DNS resolution for the given host with the provided timeout.
func Resolve(ctx context.Context, host string) (Result, error) {
	start := time.Now()
	res := Result{IPv4: []string{}, IPv6: []string{}}

	ips, err := net.DefaultResolver.LookupIPAddr(ctx, host)
	res.Duration = time.Since(start)
	if err != nil {
		return res, err
	}

	for _, ip := range ips {
		if ip.IP.To4() != nil {
			res.IPv4 = append(res.IPv4, ip.IP.String())
		} else {
			res.IPv6 = append(res.IPv6, ip.IP.String())
		}
	}
	return res, nil
}
