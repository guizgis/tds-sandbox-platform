package controllers

import (
	"context"
	"time"
	tdsv1 "tds.io/api/v1"
	corev1 "k8s.io/api/core/v1"
	"k8s.io/apimachinery/pkg/runtime"
	ctrl "sigs.k8s.io/controller-runtime"
	"sigs.k8s.io/controller-runtime/pkg/client"
)

// SandboxReconciler 核心控制器
type SandboxReconciler struct {
	client.Client
	Scheme *runtime.Scheme
}

func (r *SandboxReconciler) Reconcile(ctx context.Context, req ctrl.Request) (ctrl.Result, error) {
	var sandbox tdsv1.Sandbox
	if err := r.Get(ctx, req.NamespacedName, &sandbox); err != nil {
		return ctrl.Result{}, client.IgnoreNotFound(err)
	}

	// 状态机处理逻辑
	switch sandbox.Status.State {
	case "":
		return r.handleNewSandbox(ctx, &sandbox)
	case "PRE-FLIGHT":
		return r.handlePreFlight(ctx, &sandbox)
	case "PROVISIONING":
		return r.handleProvisioning(ctx, &sandbox)
	case "RUNNING":
		return r.handleRunning(ctx, &sandbox)
	}

	return ctrl.Result{}, nil
}

// handleNewSandbox: 初始化
func (r *SandboxReconciler) handleNewSandbox(ctx context.Context, sb *tdsv1.Sandbox) (ctrl.Result, error) {
	sb.Status.State = "PRE-FLIGHT"
	sb.Status.CreatedAt = time.Now().Format(time.RFC3339)
	err := r.Status().Update(ctx, sb)
	return ctrl.Result{Requeue: true}, err
}

// handlePreFlight: 调用 OPA 进行策略校验 (模拟)
func (r *SandboxReconciler) handlePreFlight(ctx context.Context, sb *tdsv1.Sandbox) (ctrl.Result, error) {
	// TODO: 调用 OPA API
	sb.Status.State = "PROVISIONING"
	err := r.Status().Update(ctx, sb)
	return ctrl.Result{Requeue: true}, err
}

// handleProvisioning: 创建 Namespace 和 Pod (模拟)
func (r *SandboxReconciler) handleProvisioning(ctx context.Context, sb *tdsv1.Sandbox) (ctrl.Result, error) {
	// TODO: 实际创建 K8s 资源
	sb.Status.State = "RUNNING"
	err := r.Status().Update(ctx, sb)
	return ctrl.Result{}, err
}

// handleRunning: 监控与回收逻辑
func (r *SandboxReconciler) handleRunning(ctx context.Context, sb *tdsv1.Sandbox) (ctrl.Result, error) {
	// TODO: 检查 TTL
	return ctrl.Result{}, nil
}

func (r *SandboxReconciler) SetupWithManager(mgr ctrl.Manager) error {
	return ctrl.NewControllerManagedBy(mgr).
		For(&tdsv1.Sandbox{}).
		Complete(r)
}
