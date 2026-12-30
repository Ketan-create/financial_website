/**
 * Yashraj Financial Services (YFS) - Main Interactive Scripts
 * Handles navigation, EMI calculator, loan card pre-selection,
 * and client-side loan inquiry form validation & submission.
 */

(function () {
  'use strict';

  /**
   * Formats a number into standard Indian Rupee notation (e.g. ₹15,00,000).
   * @param {number} value
   * @returns {string}
   */
  function formatINR(value) {
    if (!Number.isFinite(value)) return '₹0';
    return '₹' + Math.round(value).toLocaleString('en-IN');
  }

  /**
   * Clamps a numeric value between min and max bounds.
   * @param {number} val
   * @param {number} min
   * @param {number} max
   * @returns {number}
   */
  function clamp(val, min, max) {
    return Math.min(Math.max(val, min), max);
  }

  /**
   * Sets the CSS custom property driving the filled track on range sliders.
   * @param {HTMLInputElement} slider
   */
  function updateSliderTrack(slider) {
    if (!slider) return;
    const min = parseFloat(slider.min) || 0;
    const max = parseFloat(slider.max) || 100;
    const val = parseFloat(slider.value) || min;
    const percent = ((val - min) / (max - min)) * 100;
    slider.style.setProperty('--slider-progress', percent + '%');
  }

  /**
   * Initializes sticky header shadow and responsive mobile navigation drawer.
   */
  function initNavigation() {
    const header = document.getElementById('site-header');
    const menuBtn = document.getElementById('mobile-menu-btn');
    const mobileMenu = document.getElementById('mobile-menu');
    const openIcon = document.getElementById('menu-icon-open');
    const closeIcon = document.getElementById('menu-icon-close');
    const mobileLinks = document.querySelectorAll('.mobile-nav-link');

    if (header) {
      const toggleHeaderShadow = () => {
        if (window.scrollY > 12) {
          header.classList.add('nav-scrolled');
        } else {
          header.classList.remove('nav-scrolled');
        }
      };
      toggleHeaderShadow();
      window.addEventListener('scroll', toggleHeaderShadow, { passive: true });
    }

    if (menuBtn && mobileMenu) {
      const setMenuState = (isOpen) => {
        mobileMenu.classList.toggle('hidden', !isOpen);
        menuBtn.setAttribute('aria-expanded', String(isOpen));
        if (openIcon && closeIcon) {
          openIcon.classList.toggle('hidden', isOpen);
          closeIcon.classList.toggle('hidden', !isOpen);
        }
      };

      menuBtn.addEventListener('click', () => {
        const isCurrentlyOpen = menuBtn.getAttribute('aria-expanded') === 'true';
        setMenuState(!isCurrentlyOpen);
      });

      mobileLinks.forEach((link) => {
        link.addEventListener('click', () => setMenuState(false));
      });

      document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && menuBtn.getAttribute('aria-expanded') === 'true') {
          setMenuState(false);
          menuBtn.focus();
        }
      });
    }
  }

  /**
   * Initializes the interactive EMI calculator with synced sliders/inputs,
   * quick presets, and real-time SVG donut chart updates.
   */
  function initEmiCalculator() {
    const amountSlider = document.getElementById('emi-amount-slider');
    const amountInput = document.getElementById('emi-amount-input');
    const rateSlider = document.getElementById('emi-rate-slider');
    const rateInput = document.getElementById('emi-rate-input');
    const tenureSlider = document.getElementById('emi-tenure-slider');
    const tenureInput = document.getElementById('emi-tenure-input');

    if (!amountSlider || !amountInput || !rateSlider || !rateInput || !tenureSlider || !tenureInput) {
      return;
    }

    const amountFormattedEl = document.getElementById('emi-amount-formatted');
    const tenureMonthsEl = document.getElementById('emi-tenure-months');
    const monthlyValueEl = document.getElementById('emi-monthly-value');
    const principalValueEl = document.getElementById('emi-principal-value');
    const interestValueEl = document.getElementById('emi-interest-value');
    const totalValueEl = document.getElementById('emi-total-value');
    const principalPctCenterEl = document.getElementById('emi-principal-percent');
    const principalPctLabelEl = document.getElementById('emi-principal-pct-label');
    const interestPctLabelEl = document.getElementById('emi-interest-pct-label');
    const progressPrincipalEl = document.getElementById('emi-progress-principal');
    const donutPrincipalEl = document.getElementById('emi-donut-principal');
    const applyEmiBtn = document.getElementById('apply-emi-btn');
    const presetButtons = document.querySelectorAll('.emi-preset-btn');

    const DONUT_RADIUS = 60;
    const DONUT_CIRCUMFERENCE = 2 * Math.PI * DONUT_RADIUS;

    function calculateAndRender() {
      const principal = clamp(parseFloat(amountSlider.value) || 50000, 50000, 50000000);
      const annualRate = clamp(parseFloat(rateSlider.value) || 7, 7, 24);
      const years = clamp(parseFloat(tenureSlider.value) || 1, 1, 30);

      const months = Math.round(years * 12);
      const monthlyRate = annualRate / 12 / 100;

      let emi = 0;
      if (monthlyRate === 0) {
        emi = principal / months;
      } else {
        const factor = Math.pow(1 + monthlyRate, months);
        emi = (principal * monthlyRate * factor) / (factor - 1);
      }

      const totalPayable = emi * months;
      const totalInterest = Math.max(0, totalPayable - principal);

      const principalShare = totalPayable > 0 ? (principal / totalPayable) * 100 : 100;
      const interestShare = Math.max(0, 100 - principalShare);

      // Update display texts
      if (amountFormattedEl) amountFormattedEl.textContent = formatINR(principal);
      if (tenureMonthsEl) tenureMonthsEl.textContent = months + (months === 1 ? ' Month' : ' Months');
      if (monthlyValueEl) monthlyValueEl.textContent = formatINR(emi);
      if (principalValueEl) principalValueEl.textContent = formatINR(principal);
      if (interestValueEl) interestValueEl.textContent = formatINR(totalInterest);
      if (totalValueEl) totalValueEl.textContent = formatINR(totalPayable);

      if (principalPctCenterEl) principalPctCenterEl.textContent = Math.round(principalShare) + '%';
      if (principalPctLabelEl) principalPctLabelEl.textContent = principalShare.toFixed(1) + '%';
      if (interestPctLabelEl) interestPctLabelEl.textContent = interestShare.toFixed(1) + '%';
      if (progressPrincipalEl) progressPrincipalEl.style.width = principalShare.toFixed(1) + '%';

      // Update SVG donut stroke
      if (donutPrincipalEl) {
        const principalArc = (principalShare / 100) * DONUT_CIRCUMFERENCE;
        donutPrincipalEl.setAttribute(
          'stroke-dasharray',
          principalArc.toFixed(2) + ' ' + DONUT_CIRCUMFERENCE.toFixed(2)
        );
      }

      updateSliderTrack(amountSlider);
      updateSliderTrack(rateSlider);
      updateSliderTrack(tenureSlider);
    }

    /**
     * Binds a range slider and number input pair in both directions.
     */
    function bindPair(slider, input, min, max, isInteger) {
      slider.addEventListener('input', () => {
        input.value = slider.value;
        calculateAndRender();
      });

      input.addEventListener('input', () => {
        const raw = parseFloat(input.value);
        if (!Number.isNaN(raw)) {
          slider.value = clamp(raw, min, max);
          calculateAndRender();
        }
      });

      input.addEventListener('blur', () => {
        const raw = parseFloat(input.value);
        const clamped = Number.isNaN(raw) ? min : clamp(raw, min, max);
        const normalized = isInteger ? Math.round(clamped) : Math.round(clamped * 100) / 100;
        input.value = normalized;
        slider.value = normalized;
        calculateAndRender();
      });
    }

    bindPair(amountSlider, amountInput, 50000, 50000000, true);
    bindPair(rateSlider, rateInput, 7, 24, false);
    bindPair(tenureSlider, tenureInput, 1, 30, true);

    // Quick preset buttons
    presetButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const amount = btn.getAttribute('data-amount');
        const rate = btn.getAttribute('data-rate');
        const tenure = btn.getAttribute('data-tenure');

        if (amount) {
          amountSlider.value = amount;
          amountInput.value = amount;
        }
        if (rate) {
          rateSlider.value = rate;
          rateInput.value = rate;
        }
        if (tenure) {
          tenureSlider.value = tenure;
          tenureInput.value = tenure;
        }
        calculateAndRender();
      });
    });

    // Pass calculated principal to inquiry form
    if (applyEmiBtn) {
      applyEmiBtn.addEventListener('click', () => {
        const inquiryAmountField = document.getElementById('loan-amount');
        const contactSection = document.getElementById('contact');
        const inquiryCard = document.getElementById('inquiry-card');
        const fullNameField = document.getElementById('full-name');

        if (inquiryAmountField) {
          inquiryAmountField.value = amountSlider.value;
          clearFieldError(inquiryAmountField);
        }
        if (contactSection) {
          contactSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        if (inquiryCard) {
          inquiryCard.classList.remove('form-highlight');
          void inquiryCard.offsetWidth;
          inquiryCard.classList.add('form-highlight');
        }
        if (fullNameField) {
          setTimeout(() => fullNameField.focus({ preventScroll: true }), 450);
        }
      });
    }

    calculateAndRender();
  }

  /**
   * Highlights a form field with an inline error message.
   */
  function showFieldError(field, message) {
    if (!field) return;
    field.classList.add('border-red-500', 'focus:border-red-500');
    field.classList.remove('border-slate-300');
    const errorEl = field.parentElement ? field.parentElement.querySelector('.error-msg') : null;
    if (errorEl) {
      errorEl.textContent = message;
      errorEl.classList.remove('hidden');
    }
  }

  /**
   * Clears any inline error state from a form field.
   */
  function clearFieldError(field) {
    if (!field) return;
    field.classList.remove('border-red-500', 'focus:border-red-500');
    field.classList.add('border-slate-300');
    const errorEl = field.parentElement ? field.parentElement.querySelector('.error-msg') : null;
    if (errorEl) {
      errorEl.textContent = '';
      errorEl.classList.add('hidden');
    }
  }

  /**
   * Connects "Inquire Now" buttons on the 6 loan cards to pre-select the
   * corresponding Loan Type in the inquiry form and scroll smoothly.
   */
  function initLoanCardSelection() {
    const inquireBtns = document.querySelectorAll('.inquire-loan-btn');
    const loanTypeSelect = document.getElementById('loan-type');
    const contactSection = document.getElementById('contact');
    const inquiryCard = document.getElementById('inquiry-card');
    const fullNameField = document.getElementById('full-name');

    if (!inquireBtns.length || !loanTypeSelect) return;

    inquireBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const selectedType = btn.getAttribute('data-loan-type');
        if (selectedType) {
          loanTypeSelect.value = selectedType;
          clearFieldError(loanTypeSelect);
        }
        if (contactSection) {
          contactSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        if (inquiryCard) {
          inquiryCard.classList.remove('form-highlight');
          void inquiryCard.offsetWidth;
          inquiryCard.classList.add('form-highlight');
        }
        if (fullNameField) {
          setTimeout(() => fullNameField.focus({ preventScroll: true }), 450);
        }
      });
    });
  }

  /**
   * Initializes client-side validation, Formspree/Web3Forms submission,
   * and WhatsApp fallback submission on the Loan Inquiry Form.
   */
  function initInquiryForm() {
    const form = document.getElementById('loan-inquiry-form');
    if (!form) return;

    const fullName = document.getElementById('full-name');
    const mobile = document.getElementById('mobile');
    const email = document.getElementById('email');
    const loanType = document.getElementById('loan-type');
    const loanAmount = document.getElementById('loan-amount');
    const city = document.getElementById('city');
    const consent = document.getElementById('privacy-consent');
    const consentError = document.getElementById('consent-error');
    const statusBox = document.getElementById('form-status');
    const submitBtn = document.getElementById('submit-inquiry-btn');
    const whatsappBtn = document.getElementById('whatsapp-submit-btn');

    function setStatus(type, htmlMessage) {
      if (!statusBox) return;
      statusBox.className = 'mt-5 rounded-xl border p-4 text-sm';
      if (type === 'success') {
        statusBox.classList.add('border-emerald-200', 'bg-emerald-50', 'text-emerald-900');
      } else if (type === 'warning') {
        statusBox.classList.add('border-amber-200', 'bg-amber-50', 'text-amber-900');
      } else {
        statusBox.classList.add('border-red-200', 'bg-red-50', 'text-red-900');
      }
      statusBox.innerHTML = htmlMessage;
      statusBox.classList.remove('hidden');
    }

    function normalizeMobile(raw) {
      const digits = raw.replace(/\D/g, '');
      if (digits.length === 12 && digits.startsWith('91')) {
        return digits.slice(2);
      }
      if (digits.length === 11 && digits.startsWith('0')) {
        return digits.slice(1);
      }
      return digits;
    }

    function validateForm() {
      let isValid = true;
      if (statusBox) statusBox.classList.add('hidden');

      [fullName, mobile, email, loanType, loanAmount, city].forEach(clearFieldError);
      if (consentError) {
        consentError.textContent = '';
        consentError.classList.add('hidden');
      }

      if (!fullName.value.trim() || fullName.value.trim().length < 2) {
        showFieldError(fullName, 'Please enter your full name.');
        isValid = false;
      }

      const cleanMobile = normalizeMobile(mobile.value);
      if (!/^[6-9]\d{9}$/.test(cleanMobile)) {
        showFieldError(mobile, 'Please enter a valid 10-digit Indian mobile number.');
        isValid = false;
      }

      const emailVal = email.value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(emailVal)) {
        showFieldError(email, 'Please enter a valid email address.');
        isValid = false;
      }

      if (!loanType.value) {
        showFieldError(loanType, 'Please select a loan product.');
        isValid = false;
      }

      const amountVal = parseFloat(loanAmount.value);
      if (Number.isNaN(amountVal) || amountVal < 50000) {
        showFieldError(loanAmount, 'Please enter an approximate amount of at least ₹50,000.');
        isValid = false;
      }

      if (!city.value.trim() || city.value.trim().length < 2) {
        showFieldError(city, 'Please enter your city.');
        isValid = false;
      }

      if (!consent.checked) {
        if (consentError) {
          consentError.textContent = 'Please agree to the Privacy Policy before submitting.';
          consentError.classList.remove('hidden');
        }
        isValid = false;
      }

      return isValid;
    }

    // Clear errors as user edits fields
    [fullName, mobile, email, loanType, loanAmount, city].forEach((field) => {
      if (!field) return;
      const evt = field.tagName === 'SELECT' ? 'change' : 'input';
      field.addEventListener(evt, () => clearFieldError(field));
    });

    if (consent && consentError) {
      consent.addEventListener('change', () => {
        if (consent.checked) {
          consentError.textContent = '';
          consentError.classList.add('hidden');
        }
      });
    }

    // Primary Form Submission
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!validateForm()) return;

      const actionUrl = (form.getAttribute('action') || '').trim();
      const isPlaceholder = !actionUrl || actionUrl.includes('[INSERT');

      if (isPlaceholder) {
        setStatus(
          'warning',
          '<strong>Form Endpoint Not Yet Configured:</strong> Replace <code>[INSERT_FORMSPREE_OR_WEB3FORMS_ENDPOINT]</code> in <code>index.html</code> with your Formspree or Web3Forms URL to receive email submissions automatically. Meanwhile, you can use the <strong>Send via WhatsApp</strong> button below.'
        );
        return;
      }

      const originalBtnText = submitBtn ? submitBtn.textContent : 'Submit Loan Inquiry';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Submitting...';
      }

      try {
        const formData = new FormData(form);
        const response = await fetch(actionUrl, {
          method: 'POST',
          body: formData,
          headers: { Accept: 'application/json' },
        });

        const result = await response.json().catch(() => null);

        if (response.ok && (!result || result.success !== false)) {
          form.reset();
          setStatus(
            'success',
            '<strong>Thank you!</strong> Your loan inquiry has been received by Yashraj Financial Services. Our advisor will contact you shortly during business hours (Mon&ndash;Sat, 10:00 AM &ndash; 7:00 PM).'
          );
        } else {
          setStatus(
            'error',
            'We could not submit your inquiry right now. Please try again or reach us directly via WhatsApp or phone.'
          );
        }
      } catch (err) {
        setStatus(
          'error',
          'Network error while submitting your inquiry. Please check your connection or use the <strong>Send via WhatsApp</strong> option.'
        );
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = originalBtnText;
        }
      }
    });

    // Fallback: Send via WhatsApp
    if (whatsappBtn) {
      whatsappBtn.addEventListener('click', () => {
        if (!validateForm()) return;

        const rawWa = (whatsappBtn.getAttribute('data-whatsapp') || '').trim();
        if (!rawWa || rawWa.includes('[INSERT')) {
          setStatus(
            'warning',
            '<strong>WhatsApp Number Not Yet Configured:</strong> Replace <code>[INSERT WHATSAPP]</code> in <code>index.html</code> with your WhatsApp number (e.g., <code>9198XXXXXXXX</code> without + or spaces) to enable one-click WhatsApp inquiries.'
          );
          return;
        }

        const waDigits = rawWa.replace(/\D/g, '');
        const cleanMobile = normalizeMobile(mobile.value);
        const formattedAmt = formatINR(parseFloat(loanAmount.value));
        const message = [
          'Hello Yashraj Financial Services (YFS),',
          'I would like to inquire about a loan:',
          '',
          '*Name:* ' + fullName.value.trim(),
          '*Mobile:* ' + cleanMobile,
          '*Email:* ' + email.value.trim(),
          '*Loan Type:* ' + loanType.value,
          '*Approx. Amount:* ' + formattedAmt,
          '*City:* ' + city.value.trim(),
        ].join('\n');

        const waUrl = 'https://wa.me/' + waDigits + '?text=' + encodeURIComponent(message);
        window.open(waUrl, '_blank', 'noopener,noreferrer');
      });
    }
  }

  /**
   * Updates footer copyright year dynamically.
   */
  function initCopyrightYear() {
    const yearEl = document.getElementById('current-year');
    if (yearEl) {
      yearEl.textContent = String(new Date().getFullYear());
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    initNavigation();
    initEmiCalculator();
    initLoanCardSelection();
    initInquiryForm();
    initCopyrightYear();
  });
})();
