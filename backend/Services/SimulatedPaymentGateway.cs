// Demo payment gateway performing Luhn, card-brand, expiry, and CVV validation without storing raw PAN/CVV.
using System.Security.Cryptography;
using Ars.Api.Services.Interfaces;

namespace Ars.Api.Services;

/// <summary>
/// Simulates card authorization responses using deterministic test card numbers for local development.
/// </summary>
public class SimulatedPaymentGateway : IPaymentGateway
{
    /// <summary>
    /// Validates card details and simulates approve/decline outcomes for demo test cards.
    /// Never persists or logs full card numbers or CVV values.
    /// </summary>
    public Task<PaymentGatewayResult> ChargeAsync(PaymentGatewayRequest request, CancellationToken ct = default)
    {
        if (request.Amount <= 0m)
        {
            throw new ArgumentException("Payment amount must be greater than zero.");
        }

        if (string.IsNullOrWhiteSpace(request.CardholderName) || request.CardholderName.Trim().Length < 2)
        {
            throw new ArgumentException("Cardholder name is required.");
        }

        var digits = new string((request.CardNumber ?? string.Empty).Where(char.IsDigit).ToArray());
        if (digits.Length < 13 || digits.Length > 19)
        {
            throw new ArgumentException("Card number must contain between 13 and 19 digits.");
        }

        if (!PassesLuhn(digits))
        {
            throw new ArgumentException("Invalid card number (failed Luhn check).");
        }

        var brand = DetectBrand(digits);
        if (!IsValidLengthForBrand(brand, digits.Length))
        {
            throw new ArgumentException($"Invalid card length for {brand}.");
        }

        var normalizedExpiry = NormalizeAndValidateExpiry(request.CardExpiry);
        var cvvDigits = new string((request.Cvv ?? string.Empty).Where(char.IsDigit).ToArray());
        var expectedCvvLen = brand == "Amex" ? 4 : 3;
        if (cvvDigits.Length != expectedCvvLen)
        {
            throw new ArgumentException($"Security code (CVV) must be {expectedCvvLen} digits for {brand}.");
        }

        var last4 = digits[^4..];

        var failureReason = digits switch
        {
            "4000000000000002" => "Card was declined by the issuing bank.",
            "4000000000009995" => "Insufficient funds on this card.",
            "4000000000000127" => "Security code (CVV) verification failed.",
            _ => null
        };

        if (failureReason != null)
        {
            return Task.FromResult(new PaymentGatewayResult
            {
                Succeeded = false,
                CardLast4 = last4,
                CardBrand = brand,
                CardExpiry = normalizedExpiry,
                FailureReason = failureReason
            });
        }

        var txnHex = Convert.ToHexString(RandomNumberGenerator.GetBytes(6));
        return Task.FromResult(new PaymentGatewayResult
        {
            Succeeded = true,
            CardLast4 = last4,
            CardBrand = brand,
            CardExpiry = normalizedExpiry,
            TransactionId = $"SIM-{txnHex}"
        });
    }

    public static bool PassesLuhn(string digits)
    {
        var sum = 0;
        var alternate = false;
        for (var i = digits.Length - 1; i >= 0; i--)
        {
            var n = digits[i] - '0';
            if (alternate)
            {
                n *= 2;
                if (n > 9) n -= 9;
            }
            sum += n;
            alternate = !alternate;
        }
        return sum % 10 == 0;
    }

    public static string DetectBrand(string digits)
    {
        if (digits.StartsWith("4", StringComparison.Ordinal)) return "Visa";
        if (digits.StartsWith("34", StringComparison.Ordinal) || digits.StartsWith("37", StringComparison.Ordinal)) return "Amex";
        if (digits.Length >= 2)
        {
            var prefix2 = int.Parse(digits[..2]);
            if (prefix2 >= 51 && prefix2 <= 55) return "Mastercard";
        }
        if (digits.Length >= 4)
        {
            var prefix4 = int.Parse(digits[..4]);
            if (prefix4 >= 2221 && prefix4 <= 2720) return "Mastercard";
        }
        return "Card";
    }

    private static bool IsValidLengthForBrand(string brand, int len)
    {
        return brand switch
        {
            "Visa" => len is 13 or 16 or 19,
            "Mastercard" => len == 16,
            "Amex" => len == 15,
            _ => len is >= 13 and <= 19
        };
    }

    private static string NormalizeAndValidateExpiry(string? rawExpiry)
    {
        var raw = (rawExpiry ?? string.Empty).Trim();
        var parts = raw.Split('/');
        if (parts.Length != 2 ||
            !int.TryParse(parts[0], out var month) ||
            month < 1 || month > 12 ||
            !int.TryParse(parts[1], out var yearPart))
        {
            throw new ArgumentException("Card expiry must be in MM/YY format.");
        }

        var fullYear = parts[1].Length == 2 ? 2000 + yearPart : yearPart;
        var now = DateTime.UtcNow;
        if (fullYear < now.Year || (fullYear == now.Year && month < now.Month))
        {
            throw new ArgumentException("Card has expired.");
        }

        return $"{month:D2}/{fullYear % 100:D2}";
    }
}
